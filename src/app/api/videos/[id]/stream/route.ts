import { NextResponse } from "next/server";
import { GetObjectCommand } from "@aws-sdk/client-s3";
import { s3, BUCKET_NAME } from "@/lib/s3";
import { prisma } from "@/lib/prisma";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> | { id: string } }
) {
  try {
    const { id } = await Promise.resolve(params);
    const url = new URL(request.url);
    const token = url.searchParams.get("token");
    const authHeader = request.headers.get("authorization");
    const isWorker =
      authHeader === `Bearer ${process.env.WORKER_SECRET || "dev-secret-key"}` ||
      token === (process.env.WORKER_SECRET || "dev-secret-key");

    let video;
    if (isWorker) {
      video = await prisma.video.findUnique({ where: { id } });
      if (!video) return new NextResponse("Not Found", { status: 404 });
    } else {
      const session = await getServerSession(authOptions);
      if (!session?.user?.email) return new NextResponse("Unauthorized", { status: 401 });
      const user = await prisma.user.findUnique({ where: { email: session.user.email } });
      if (!user) return new NextResponse("Unauthorized", { status: 401 });

      video = await prisma.video.findUnique({ where: { id } });
      if (!video || video.userId !== user.id) return new NextResponse("Not Found", { status: 404 });
    }

    const rangeHeader = request.headers.get("range") || undefined;

    let s3Response;
    try {
      s3Response = await s3.send(
        new GetObjectCommand({
          Bucket: BUCKET_NAME,
          Key: video.storageKey,
          ...(rangeHeader ? { Range: rangeHeader } : {}),
        })
      );
    } catch (err: any) {
      if (err?.$metadata?.httpStatusCode === 416 || err?.name === "InvalidRange") {
        return new NextResponse("Range Not Satisfiable", { status: 416 });
      }
      throw err;
    }

    const body = s3Response.Body;
    if (!body) {
      return new NextResponse("Video stream unavailable", { status: 404 });
    }

    const webStream =
      typeof (body as any).transformToWebStream === "function"
        ? (body as any).transformToWebStream()
        : (body as any);

    const headers = new Headers();
    headers.set("Access-Control-Allow-Origin", "*");
    headers.set("Content-Type", s3Response.ContentType || video.mimeType || "video/mp4");
    headers.set("Accept-Ranges", "bytes");
    headers.set("Cache-Control", "private, max-age=3600");

    if (s3Response.ContentLength !== undefined) {
      headers.set("Content-Length", s3Response.ContentLength.toString());
    }
    if (s3Response.ContentRange) {
      headers.set("Content-Range", s3Response.ContentRange);
    }

    const status = rangeHeader && s3Response.ContentRange ? 206 : 200;

    return new Response(webStream, {
      status,
      headers,
    });
  } catch (error) {
    console.error("Error streaming video:", error);
    return new NextResponse("Internal Server Error", { status: 500 });
  }
}
