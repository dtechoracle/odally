"use client";

import React, { useRef, useState } from "react";
import Link from "next/link";
import { Upload, Video as VideoIcon, FileVideo, Play, Trash2, AlertCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardFooter } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  Dialog, DialogContent, DialogTitle, DialogHeader,
} from "@/components/ui/dialog";
import {
  AlertDialog, AlertDialogTrigger, AlertDialogContent, AlertDialogTitle, AlertDialogDescription, AlertDialogFooter, AlertDialogCancel, AlertDialogAction,
} from "@/components/ui/alert-dialog";
import { Progress } from "@/components/ui/progress";
import { DashboardShell } from "@/components/layout/DashboardShell";

function formatFileSize(bytes: number): string {
  if (!bytes) return "0 B";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1048576) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / 1048576).toFixed(1)} MB`;
}

export default function VideosPage() {
  const uploadInputRef = useRef<HTMLInputElement>(null);
  const [videos, setVideos] = useState<any[]>([]);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [previewVideo, setPreviewVideo] = useState<any | null>(null);
  const [previewError, setPreviewError] = useState(false);
  const [failedThumbnails, setFailedThumbnails] = useState<Record<string, boolean>>({});
  const [isDragging, setIsDragging] = useState(false);

  React.useEffect(() => {
    fetchVideos();
  }, []);

  const fetchVideos = async () => {
    try {
      const res = await fetch("/api/videos");
      if (res.ok) {
        const data = await res.json();
        setVideos(data.videos || []);
      }
    } catch (e) { console.error(e); }
  };

  const handleFile = async (file: File) => {
    setIsUploading(true);
    setUploadProgress(10);

    try {
      // Extract video duration and resolution
      const videoEl = document.createElement("video");
      videoEl.preload = "metadata";
      const fileUrl = URL.createObjectURL(file);

      await new Promise<void>((resolve, reject) => {
        videoEl.onloadedmetadata = () => resolve();
        videoEl.onerror = () => reject(new Error("Invalid video file"));
        videoEl.src = fileUrl;
      });

      const duration = Number.isFinite(videoEl.duration) ? videoEl.duration : 0;
      const width = videoEl.videoWidth || 0;
      const height = videoEl.videoHeight || 0;
      const m = Math.floor(duration / 60);
      const s = Math.floor(duration % 60);
      const durationFormatted = `${m}:${s.toString().padStart(2, "0")}`;
      URL.revokeObjectURL(fileUrl);
      setUploadProgress(20);

      const mimeType = file.type || "video/mp4";
      const uploadUrl = `/api/videos/upload?filename=${encodeURIComponent(file.name)}&mimeType=${encodeURIComponent(mimeType)}&size=${file.size}&duration=${duration}&durationFormatted=${encodeURIComponent(durationFormatted)}&width=${width}&height=${height}`;
      const uploadRes = await fetch(uploadUrl, {
        method: "POST",
        headers: { "Content-Type": mimeType },
        body: file,
      });

      if (!uploadRes.ok) throw new Error("Upload failed: " + await uploadRes.text());
      setUploadProgress(100);
      setTimeout(() => {
        setIsUploading(false);
        setUploadProgress(0);
        fetchVideos();
      }, 600);
    } catch (error) {
      console.error(error);
      alert("Failed to upload video");
      setIsUploading(false);
      setUploadProgress(0);
    }
  };

  const handleDelete = async (id: string) => {
    try {
      const res = await fetch(`/api/videos/${id}`, { method: "DELETE" });
      if (res.ok) {
        setVideos((prev) => prev.filter((v) => v.id !== id));
        if (previewVideo?.id === id) setPreviewVideo(null);
      }
    } catch (e) {
      console.error("Failed to delete video:", e);
    }
  };

  const openPreview = (video: any) => {
    setPreviewError(false);
    setPreviewVideo(video);
  };

  return (
    <DashboardShell>
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">Presentation Library</h1>
            <p className="text-sm text-slate-500 mt-1">Manage everything your agent can present.</p>
          </div>
          <div>
            <Button
              type="button"
              size="sm"
              className="bg-sky-500 shadow-sm shadow-sky-200"
              onClick={() => uploadInputRef.current?.click()}
            >
              <Upload className="h-3.5 w-3.5 mr-1.5" /> Upload Video
            </Button>
            <Input
              ref={uploadInputRef}
              type="file"
              accept="video/mp4,video/webm,video/quicktime"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) handleFile(file);
                e.target.value = "";
              }}
            />
          </div>
        </div>

        {isUploading && (
          <Card className="border-sky-200">
            <CardContent className="pt-6">
              <div className="flex items-center gap-3">
                <Upload className="h-5 w-5 text-sky-500 animate-bounce" />
                <div className="flex-1">
                  <p className="text-sm font-medium text-slate-900">Uploading video...</p>
                  <Progress value={Math.min(uploadProgress, 100)} className="mt-2" />
                </div>
                <span className="text-xs text-slate-500">{Math.round(Math.min(uploadProgress, 100))}%</span>
              </div>
            </CardContent>
          </Card>
        )}

        <div
          onDragOver={(e) => {
            e.preventDefault();
            setIsDragging(true);
          }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={(e) => {
            e.preventDefault();
            setIsDragging(false);
            const file = e.dataTransfer.files?.[0];
            if (file) handleFile(file);
          }}
          className={`border-2 border-dashed rounded-xl p-12 text-center transition-all ${
            isDragging ? "border-sky-400 bg-sky-50/50" : "border-slate-300 hover:border-sky-300 hover:bg-sky-50/30"
          }`}
        >
          <div className="flex flex-col items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-slate-100"><FileVideo className="h-6 w-6 text-slate-400" /></div>
            <div>
              <p className="text-sm font-medium text-slate-900">Drop your presentation here</p>
              <p className="text-xs text-slate-500 mt-1">MP4, MOV, or WebM up to 500MB</p>
            </div>
            <Button type="button" variant="outline" size="sm" className="mt-1" onClick={() => uploadInputRef.current?.click()}>Browse Files</Button>
          </div>
        </div>

        {videos.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {videos.map((video) => (
              <Card key={video.id} className="border-slate-200/60 overflow-hidden group hover:shadow-sm transition-shadow">
                <div
                  className="relative h-44 bg-slate-950 flex items-center justify-center overflow-hidden cursor-pointer"
                  onClick={() => openPreview(video)}
                >
                  {!failedThumbnails[video.id] ? (
                    <video
                      src={`/api/videos/${video.id}/stream#t=0.1`}
                      preload="metadata"
                      muted
                      playsInline
                      onError={() => setFailedThumbnails((prev) => ({ ...prev, [video.id]: true }))}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <VideoIcon className="h-10 w-10 text-slate-600" />
                  )}
                  <div className="absolute inset-0 bg-black/10 group-hover:bg-black/30 transition-colors" />
                  <div className="absolute inset-0 flex items-center justify-center opacity-85 group-hover:opacity-100 transition-opacity pointer-events-none">
                    <div className="h-10 w-10 rounded-full bg-white/90 flex items-center justify-center shadow-sm">
                      <Play className="h-4 w-4 text-slate-900 ml-0.5" />
                    </div>
                  </div>
                  <span className="absolute bottom-2 right-2 bg-black/70 text-white text-[10px] px-1.5 py-0.5 rounded font-medium">{video.durationFormatted}</span>
                  {video.width && <span className="absolute top-2 left-2 bg-black/70 text-white text-[10px] px-1.5 py-0.5 rounded font-medium">{video.width}×{video.height}</span>}
                  <div
                    className="absolute top-2 right-2 flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <AlertDialog>
                      <AlertDialogTrigger asChild>
                        <Button variant="ghost" size="sm" className="h-7 w-7 p-0 bg-white/90 hover:bg-white text-slate-700 hover:text-red-600">
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      </AlertDialogTrigger>
                      <AlertDialogContent>
                        <AlertDialogTitle>Delete video?</AlertDialogTitle>
                        <AlertDialogDescription>This will permanently delete &quot;{video.title}&quot;.</AlertDialogDescription>
                        <AlertDialogFooter>
                          <AlertDialogCancel>Cancel</AlertDialogCancel>
                          <AlertDialogAction onClick={() => handleDelete(video.id)} className="bg-red-500 hover:bg-red-600">Delete</AlertDialogAction>
                        </AlertDialogFooter>
                      </AlertDialogContent>
                    </AlertDialog>
                  </div>
                </div>
                <CardContent className="pt-3 pb-3">
                  <h3 className="text-sm font-semibold text-slate-900 truncate">{video.title}</h3>
                  <p className="text-xs text-slate-500 mt-0.5">{video.durationFormatted} • {video.width ? `${video.width} × ${video.height}` : "—"} • {formatFileSize(video.size)}</p>
                </CardContent>
                <CardFooter className="pt-0 flex gap-2">
                  <Button type="button" variant="outline" size="sm" className="flex-1 text-xs" onClick={() => openPreview(video)}>Preview</Button>
                  <Button asChild size="sm" className="flex-1 text-xs bg-sky-500 hover:bg-sky-600">
                    <Link href="/dashboard/calendar">Schedule</Link>
                  </Button>
                </CardFooter>
              </Card>
            ))}
          </div>
        ) : (
          <Card className="border-dashed border-slate-300">
            <CardContent className="flex flex-col items-center justify-center py-12 text-center">
              <VideoIcon className="h-10 w-10 text-slate-300 mb-3" />
              <p className="text-sm text-slate-500">No videos yet. Upload one to get started.</p>
            </CardContent>
          </Card>
        )}

        <Dialog open={!!previewVideo} onOpenChange={(open) => { if (!open) { setPreviewVideo(null); setPreviewError(false); } }}>
          <DialogContent className="max-w-2xl">
            <DialogHeader><DialogTitle>{previewVideo?.title}</DialogTitle></DialogHeader>
            <div className="space-y-4">
              <div className="aspect-video rounded-lg bg-black flex items-center justify-center overflow-hidden">
                {previewVideo && !previewError ? (
                  <video
                    key={previewVideo.id}
                    controls
                    autoPlay
                    playsInline
                    preload="auto"
                    src={`/api/videos/${previewVideo.id}/stream`}
                    onError={() => setPreviewError(true)}
                    className="w-full h-full object-contain"
                  />
                ) : previewError ? (
                  <div className="flex flex-col items-center gap-2 px-4 text-center text-slate-300">
                    <AlertCircle className="h-8 w-8 text-amber-400" />
                    <p className="text-sm font-medium">Preview could not be played in this browser.</p>
                    <a
                      href={`/api/videos/${previewVideo?.id}/stream`}
                      target="_blank"
                      rel="noreferrer"
                      className="text-xs text-sky-400 underline"
                    >
                      Open raw video stream
                    </a>
                  </div>
                ) : (
                  <VideoIcon className="h-16 w-16 text-slate-200" />
                )}
              </div>
              <div className="grid grid-cols-3 gap-4 text-sm">
                <div><p className="text-xs text-slate-500">Duration</p><p className="font-medium">{previewVideo?.durationFormatted}</p></div>
                <div><p className="text-xs text-slate-500">Resolution</p><p className="font-medium">{previewVideo?.width ? `${previewVideo.width} × ${previewVideo.height}` : "—"}</p></div>
                <div><p className="text-xs text-slate-500">File Size</p><p className="font-medium">{previewVideo && formatFileSize(previewVideo.size)}</p></div>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      </div>
    </DashboardShell>
  );
}
