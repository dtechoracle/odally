import { NextResponse } from "next/server";
import { DeleteObjectCommand, GetObjectCommand } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { s3, BUCKET_NAME } from "@/lib/s3";
import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";

// PATCH /api/videos/[id] - Update video record after upload completes
export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> | { id: string } }
) {
  try {
    const { id } = await Promise.resolve(params);
    const body = await request.json();
    const { duration, durationFormatted, width, height } = body;

    const video = await prisma.video.update({
      where: { id },
      data: {
        duration: duration || 0,
        durationFormatted: durationFormatted || "0:00",
        width,
        height,
        status: "ready",
      },
    });

    return NextResponse.json({ video });
  } catch (error) {
    console.error("Error updating video:", error);
    return NextResponse.json({ error: "Failed to update video" }, { status: 500 });
  }
}

// GET /api/videos/[id] - Get a video's presigned download URL
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> | { id: string } }
) {
  try {
    const { id } = await Promise.resolve(params);
    const video = await prisma.video.findUnique({ where: { id } });
    if (!video) return NextResponse.json({ error: "Video not found" }, { status: 404 });

    const url = await getSignedUrl(
      s3,
      new GetObjectCommand({ Bucket: BUCKET_NAME, Key: video.storageKey }),
      { expiresIn: 3600 }
    );

    return NextResponse.json({ url });
  } catch (error) {
    console.error("Error getting video URL:", error);
    return NextResponse.json({ error: "Failed to get video URL" }, { status: 500 });
  }
}

// DELETE /api/videos/[id] - Delete a video owned by the signed-in user
export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> | { id: string } }
) {
  try {
    const { id } = await Promise.resolve(params);
    const session = await getServerSession(authOptions);
    if (!session?.user?.email) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    const user = await prisma.user.findUnique({ where: { email: session.user.email } });
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const video = await prisma.video.findUnique({ where: { id } });
    if (!video || video.userId !== user.id) {
      return NextResponse.json({ error: "Video not found" }, { status: 404 });
    }

    try {
      await s3.send(new DeleteObjectCommand({ Bucket: BUCKET_NAME, Key: video.storageKey }));
    } catch (s3Err) {
      console.warn("Could not delete video object from S3:", s3Err);
    }

    await prisma.video.delete({ where: { id } });
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Error deleting video:", error);
    return NextResponse.json({ error: "Failed to delete video" }, { status: 500 });
  }
}
