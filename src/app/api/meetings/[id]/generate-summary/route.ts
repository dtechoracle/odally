import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";
import { generateMeetingSummaryWithAI, generateFollowUpEmailWithAI } from "@/lib/deepseek";
import { AI_SUMMARY_CREDITS, deductCredits, requireCredits } from "@/lib/credits";

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> | { id: string } }
) {
  try {
    const { id } = await Promise.resolve(params);
    const authHeader = request.headers.get("Authorization");
    const workerSecret = process.env.WORKER_SECRET || "dev-secret-key";
    const isWorker = authHeader === `Bearer ${workerSecret}`;

    let meeting;
    let userName = "the presenter";

    if (isWorker) {
      meeting = await prisma.scheduledMeeting.findUnique({
        where: { id },
        include: { video: true, user: true },
      });
      if (!meeting) return new NextResponse("Not Found", { status: 404 });
      userName = meeting.user?.name || "the presenter";
    } else {
      const session = await getServerSession(authOptions);
      if (!session?.user?.email) {
        return new NextResponse("Unauthorized", { status: 401 });
      }

      const user = await prisma.user.findUnique({
        where: { email: session.user.email },
      });
      if (!user) return new NextResponse("Unauthorized", { status: 401 });

      meeting = await prisma.scheduledMeeting.findUnique({
        where: { id },
        include: { video: true },
      });
      if (!meeting || meeting.userId !== user.id) {
        return new NextResponse("Not Found", { status: 404 });
      }
      userName = user.name || "the presenter";
    }

    // Parse existing recorded mentions or questions
    let existingMentions: any[] = [];
    if (meeting.mentions) {
      try { existingMentions = JSON.parse(meeting.mentions); } catch {}
    }
    let existingQuestions: any[] = [];
    if (meeting.attendeeQuestions) {
      try { existingQuestions = JSON.parse(meeting.attendeeQuestions); } catch {}
    }

    const creditCheck = await requireCredits(meeting.userId, AI_SUMMARY_CREDITS);
    if (!creditCheck.ok) {
      if (isWorker) {
        return NextResponse.json({
          success: false,
          skipped: true,
          reason: "insufficient_credits",
        });
      }
      return NextResponse.json(
        {
          error: `Insufficient credits. Generating an AI summary requires ${AI_SUMMARY_CREDITS} credits.`,
          code: "INSUFFICIENT_CREDITS",
          balance: creditCheck.balance,
        },
        { status: 402 }
      );
    }

    // Call DeepSeek AI solely with user briefing materials and in-call captions/questions
    // (Google Calendar metadata such as event title, times, attendees, and links are never sent)
    const aiSummary = await generateMeetingSummaryWithAI({
      userName,
      talkingPoints: meeting.talkingPoints,
      documentName: meeting.documentName,
      keywordAlerts: meeting.keywordAlerts,
      detectedMentions: existingMentions,
      attendeeQuestions: existingQuestions,
    });

    const summary = JSON.stringify(aiSummary);

    // Call DeepSeek AI to generate follow-up email draft (isolated from Google Calendar metadata)
    const followUpDraft = await generateFollowUpEmailWithAI({
      userName,
      summaryBullets: aiSummary.bullets,
      actionItems: aiSummary.actionItems,
      attendeeQuestions: existingQuestions,
    });

    const deduction = await deductCredits({
      userId: meeting.userId,
      amount: AI_SUMMARY_CREDITS,
      type: "ai_summary",
      description: "AI Executive Summary & Follow-Up Email",
      meetingId: id,
    });

    const updated = await prisma.scheduledMeeting.update({
      where: { id },
      data: {
        summary,
        followUpDraft,
        mentions: meeting.mentions || JSON.stringify([]),
        attendeeQuestions: meeting.attendeeQuestions || JSON.stringify([]),
        ...(deduction.charged > 0 ? { creditsCharged: { increment: deduction.charged } } : {}),
      },
    });

    return NextResponse.json({
      success: true,
      creditsCharged: deduction.charged,
      creditBalance: deduction.balanceAfter,
      summary: aiSummary,
      followUpDraft,
      mentions: JSON.parse(updated.mentions || "[]"),
      attendeeQuestions: JSON.parse(updated.attendeeQuestions || "[]"),
    });
  } catch (error) {
    console.error("Error generating meeting summary with DeepSeek:", error);
    return new NextResponse("Internal Server Error", { status: 500 });
  }
}
