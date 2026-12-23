import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";
import { CREDITS_PER_MINUTE, deductCredits } from "@/lib/credits";

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> | { id: string } }) {
  try {
    const { id } = await Promise.resolve(params);
    const session = await getServerSession(authOptions);
    if (!session?.user?.email) return new NextResponse("Unauthorized", { status: 401 });
    
    const user = await prisma.user.findUnique({ where: { email: session.user.email } });
    if (!user) return new NextResponse("Unauthorized", { status: 401 });

    const meeting = await prisma.scheduledMeeting.findUnique({
      where: { id },
      include: {
        video: {
          select: { title: true, durationFormatted: true }
        },
        executionLog: {
          include: {
            events: { orderBy: { timestamp: "asc" } }
          }
        }
      }
    });

    if (!meeting || meeting.userId !== user.id) {
      return new NextResponse("Not Found", { status: 404 });
    }

    return NextResponse.json({
      ...meeting,
      videoTitle: meeting.video?.title || null,
      executionEvents: meeting.executionLog?.events ?? [],
    });
  } catch (error) {
    console.error("Error fetching meeting:", error);
    return new NextResponse("Internal Server Error", { status: 500 });
  }
}

// PATCH /api/meetings/[id] - Update meeting status (e.g. Leave Meeting) or save AI summary
export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> | { id: string } }) {
  try {
    const { id } = await Promise.resolve(params);
    const authHeader = request.headers.get("Authorization");
    const workerSecret = process.env.WORKER_SECRET || "dev-secret-key";
    const isWorker = authHeader === `Bearer ${workerSecret}`;

    let meeting;
    if (!isWorker) {
      const session = await getServerSession(authOptions);
      if (!session?.user?.email) return new NextResponse("Unauthorized", { status: 401 });

      const user = await prisma.user.findUnique({ where: { email: session.user.email } });
      if (!user) return new NextResponse("Unauthorized", { status: 401 });

      meeting = await prisma.scheduledMeeting.findUnique({ where: { id } });
      if (!meeting || meeting.userId !== user.id) return new NextResponse("Not Found", { status: 404 });
    } else {
      meeting = await prisma.scheduledMeeting.findUnique({ where: { id } });
      if (!meeting) return new NextResponse("Not Found", { status: 404 });
    }

    const body = await request.json();
    const { action, status, summary, mentions, attendeeQuestions, followUpDraft } = body;

    const dataToUpdate: any = {};
    if (status) dataToUpdate.status = status;
    if (summary !== undefined) dataToUpdate.summary = summary;
    if (mentions !== undefined) {
      if (meeting.mentions) {
        try {
          const oldList = JSON.parse(meeting.mentions);
          const newList = JSON.parse(mentions);
          if (Array.isArray(oldList) && Array.isArray(newList)) {
            dataToUpdate.mentions = JSON.stringify([...oldList, ...newList]);
          } else {
            dataToUpdate.mentions = mentions;
          }
        } catch {
          dataToUpdate.mentions = mentions;
        }
      } else {
        dataToUpdate.mentions = mentions;
      }
    }
    if (attendeeQuestions !== undefined) {
      if (meeting.attendeeQuestions) {
        try {
          const oldQ = JSON.parse(meeting.attendeeQuestions);
          const newQ = JSON.parse(attendeeQuestions);
          if (Array.isArray(oldQ) && Array.isArray(newQ)) {
            dataToUpdate.attendeeQuestions = JSON.stringify([...oldQ, ...newQ]);
          } else {
            dataToUpdate.attendeeQuestions = attendeeQuestions;
          }
        } catch {
          dataToUpdate.attendeeQuestions = attendeeQuestions;
        }
      } else {
        dataToUpdate.attendeeQuestions = attendeeQuestions;
      }
    }
    if (followUpDraft !== undefined) dataToUpdate.followUpDraft = followUpDraft;

    // Emergency Leave / Stop Agent action
    if (action === "leave") {
      const completedAt = new Date();
      dataToUpdate.status = "completed";
      dataToUpdate.completedAt = completedAt;

      if (!meeting.creditsCharged && meeting.startedAt) {
        const durationMinutes = Math.max(
          1,
          Math.ceil((completedAt.getTime() - new Date(meeting.startedAt).getTime()) / 60_000)
        );
        const deduction = await deductCredits({
          userId: meeting.userId,
          amount: durationMinutes * CREDITS_PER_MINUTE,
          type: "meeting_attendance",
          description: `Live agent attendance (${durationMinutes} min · ended early)`,
          meetingId: id,
        });
        dataToUpdate.durationMinutes = durationMinutes;
        dataToUpdate.creditsCharged = deduction.charged;
      }

      // Try to notify the worker to disconnect immediately
      try {
        const workerUrl = process.env.PLAYWRIGHT_WORKER_URL || "http://localhost:8080";
        await fetch(`${workerUrl}/stop/${id}`, {
          method: "POST",
          headers: { Authorization: `Bearer ${process.env.WORKER_SECRET || "dev-secret-key"}` },
        }).catch(() => {});
      } catch {}
    }

    const updated = await prisma.scheduledMeeting.update({
      where: { id },
      data: dataToUpdate,
    });

    return NextResponse.json({ success: true, meeting: updated });
  } catch (error) {
    console.error("Error updating meeting:", error);
    return new NextResponse("Internal Server Error", { status: 500 });
  }
}

export async function DELETE(request: Request, { params }: { params: Promise<{ id: string }> | { id: string } }) {
  try {
    const { id } = await Promise.resolve(params);
    const session = await getServerSession(authOptions);
    if (!session?.user?.email) return new NextResponse("Unauthorized", { status: 401 });

    const user = await prisma.user.findUnique({ where: { email: session.user.email } });
    if (!user) return new NextResponse("Unauthorized", { status: 401 });

    const meeting = await prisma.scheduledMeeting.findUnique({ where: { id } });
    if (!meeting || meeting.userId !== user.id) return new NextResponse("Not Found", { status: 404 });

    await prisma.scheduledMeeting.delete({ where: { id } });
    return NextResponse.json({ success: true, deleted: id }, { status: 200 });
  } catch (error) {
    console.error("Error deleting meeting:", error);
    return new NextResponse("Internal Server Error", { status: 500 });
  }
}
