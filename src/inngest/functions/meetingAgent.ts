import { inngest } from "@/lib/inngest";
import { prisma } from "@/lib/prisma";
import { getGoogleTokensForUser, refreshGoogleAccessToken } from "@/lib/googleAuth";
import { CREDITS_PER_MINUTE, deductCredits, requireCredits } from "@/lib/credits";

async function logEvent(meetingId: string, status: string, level: string, message: string) {
  try {
    let log = await prisma.executionLog.findUnique({
      where: { meetingId },
    });

    if (!log) {
      log = await prisma.executionLog.create({
        data: {
          meetingId,
          status,
          startedAt: new Date(),
        },
      });
    } else {
      await prisma.executionLog.update({
        where: { id: log.id },
        data: {
          status,
          completedAt: ["completed", "failed"].includes(status) ? new Date() : undefined,
        },
      });
    }

    await prisma.executionEvent.create({
      data: {
        logId: log.id,
        event: message,
        type: level === "error" ? "error" : level === "success" ? "success" : "info",
        timestamp: new Date(),
      },
    });
  } catch (err) {
    console.error(`[logEvent] Error saving execution event for ${meetingId}:`, err);
  }
}

export const runMeetingAgent = inngest.createFunction(
  { id: "run-meeting-agent", name: "Run Odally Agent", retries: 2, triggers: [{ event: "meeting/scheduled" }] },
  async ({ event, step }) => {
    const { meetingId } = event.data;

    const meeting = await step.run("load-meeting", async () => {
      const m = await prisma.scheduledMeeting.findUnique({
        where: { id: meetingId },
        include: { video: true },
      });
      if (!m) throw new Error(`Meeting ${meetingId} not found`);
      return m;
    });

    const scheduledTime = new Date(meeting.scheduledAt).getTime();
    const now = Date.now();
    if (scheduledTime > now) {
      const targetJoinTime = new Date(Math.max(now, scheduledTime - 15 * 1000));
      if (targetJoinTime.getTime() > now) {
        await step.sleepUntil("wait-until-join-time", targetJoinTime);
      }
    }

    await step.run("mark-launching", async () => {
      await prisma.scheduledMeeting.update({
        where: { id: meetingId },
        data: { status: "launching", startedAt: new Date() },
      });
      await logEvent(meetingId, "launching", "info", "Agent is preparing to join the meeting.");
    });

    const hasCredits = await step.run("check-credits", async () => {
      const check = await requireCredits(meeting.userId, 1);
      if (!check.ok) {
        await prisma.scheduledMeeting.update({
          where: { id: meetingId },
          data: { status: "failed", completedAt: new Date() },
        });
        await logEvent(
          meetingId,
          "failed",
          "error",
          "Insufficient credits at launch time (0 credits remaining). Please top up your balance."
        );
      }
      return check.ok;
    });

    if (!hasCredits) {
      return { success: false, reason: "insufficient_credits" };
    }

    const { accessToken, refreshToken } = await step.run("get-google-tokens", async () => {
      try {
        const tokens = await getGoogleTokensForUser(meeting.userId);
        let accessToken = tokens.access_token;
        if (tokens.expires_at && tokens.expires_at * 1000 < Date.now() && tokens.refresh_token) {
          accessToken = await refreshGoogleAccessToken(tokens.refresh_token);
        }
        return { accessToken, refreshToken: tokens.refresh_token };
      } catch (err) {
        console.warn("[Inngest] No user Google tokens, relying on worker bot-profile:", err);
        return { accessToken: null, refreshToken: null };
      }
    });

    const videoUrl = await step.run("generate-video-url", async () => {
      if (meeting.materialType === "video" && meeting.video) {
        const appUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
        const token = process.env.WORKER_SECRET || "dev-secret-key";
        return `${appUrl}/api/videos/${meeting.video.id}/stream?token=${token}`;
      }
      return null;
    });

    const jobId = await step.run("launch-worker", async () => {
      const workerUrl = process.env.PLAYWRIGHT_WORKER_URL || "http://localhost:8080";
      const workerSecret = process.env.WORKER_SECRET || "dev-secret-key";

      const res = await fetch(`${workerUrl}/run`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${workerSecret}`,
        },
        body: JSON.stringify({
          meetingId,
          meetUrl: meeting.meetUrl,
          videoUrl,
          accessToken,
          refreshToken,
          scheduledAt: meeting.scheduledAt,
          agentConfig: {
            introMessage:
              meeting.introMessage ||
              "Hi everyone. I'm joining on behalf of the presenter. The session will begin shortly.",
            keywordAlerts: meeting.keywordAlerts,
            talkingPoints: meeting.talkingPoints,
            documentUrl: meeting.documentUrl,
            documentName: meeting.documentName,
            appUrl: process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000",
            workerSecret: process.env.WORKER_SECRET || "dev-secret-key",
          },
        }),
      });

      if (!res.ok) {
        const text = await res.text();
        throw new Error(`Worker rejected job: ${res.status} ${text}`);
      }

      const data = await res.json();
      return data.jobId;
    });

    await step.run("mark-running", async () => {
      await prisma.scheduledMeeting.update({
        where: { id: meetingId },
        data: { status: "running" },
      });
      await logEvent(meetingId, "running", "info", "Agent has joined the meeting.");
    });

    // Poll worker status
    for (let i = 0; i < 120; i++) {
      await step.sleep(`sleep-poll-${i}`, "30s");
      const status = await step.run(`check-status-${i}`, async () => {
        const workerUrl = process.env.PLAYWRIGHT_WORKER_URL || "http://localhost:8080";
        const res = await fetch(`${workerUrl}/status/${jobId}`, {
          headers: { "Authorization": `Bearer ${process.env.WORKER_SECRET || "dev-secret-key"}` },
        });
        if (!res.ok) return "unknown";
        const data = await res.json();
        return data.status as string;
      });

      if (status === "completed" || status === "failed") {
        await step.run("mark-final", async () => {
          const completedAt = new Date();
          let durationMinutes: number | undefined;
          let attendanceCharged = 0;

          if (status === "completed") {
            const current = await prisma.scheduledMeeting.findUnique({
              where: { id: meetingId },
              select: { startedAt: true, creditsCharged: true },
            });
            const startMs = current?.startedAt ? new Date(current.startedAt).getTime() : Date.now() - 60_000;
            durationMinutes = Math.max(1, Math.ceil((completedAt.getTime() - startMs) / 60_000));

            if (!current?.creditsCharged) {
              const deduction = await deductCredits({
                userId: meeting.userId,
                amount: durationMinutes * CREDITS_PER_MINUTE,
                type: "meeting_attendance",
                description: `Live agent attendance (${durationMinutes} min)`,
                meetingId,
              });
              attendanceCharged = deduction.charged;
            }
          }

          await prisma.scheduledMeeting.update({
            where: { id: meetingId },
            data: {
              status,
              completedAt,
              ...(durationMinutes !== undefined ? { durationMinutes } : {}),
              ...(attendanceCharged > 0 ? { creditsCharged: { increment: attendanceCharged } } : {}),
            },
          });
          await logEvent(
            meetingId,
            status,
            status === "failed" ? "error" : "success",
            status === "completed"
              ? `Meeting completed (${durationMinutes} min · ${attendanceCharged} credits used).`
              : `Meeting failed (0 credits charged).`
          );
        });

        if (status === "completed") {
          await step.run("auto-generate-summary", async () => {
            try {
              const appUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
              const workerSecret = process.env.WORKER_SECRET || "dev-secret-key";
              await fetch(`${appUrl}/api/meetings/${meetingId}/generate-summary`, {
                method: "POST",
                headers: {
                  "Authorization": `Bearer ${workerSecret}`,
                  "Content-Type": "application/json",
                },
              });
            } catch (err) {
              console.warn(`[Inngest] Auto summary generation non-fatal error for ${meetingId}:`, err);
            }
          });
        }

        return { success: status === "completed" };
      }
    }

    return { success: true };
  }
);
