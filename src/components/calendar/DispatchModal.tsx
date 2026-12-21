"use client";

import React, { useState, useEffect, useRef } from "react";
import Link from "next/link";
import {
  FileText,
  Video as VideoIcon,
  MessageSquare,
  Headphones,
  Upload,
  Check,
  Loader2,
  File,
  Calendar,
  Clock,
  Sparkles,
  ExternalLink,
} from "lucide-react";
import { format } from "date-fns";
import { cn, formatTime } from "@/lib/utils";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";

interface DispatchModalProps {
  event: any | null;
  isOpen: boolean;
  onClose: () => void;
  onSuccess: (message: string) => void;
  existingMeeting?: any | null;
}

export function DispatchModal({
  event,
  isOpen,
  onClose,
  onSuccess,
  existingMeeting,
}: DispatchModalProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [materialType, setMaterialType] = useState<"document" | "video" | "notes" | "none">("document");
  const [uploadedDoc, setUploadedDoc] = useState<{ filename: string; url: string; size: number } | null>(null);
  const [isUploadingDoc, setIsUploadingDoc] = useState(false);
  const [videos, setVideos] = useState<any[]>([]);
  const [loadingVideos, setLoadingVideos] = useState(false);
  const [selectedVideo, setSelectedVideo] = useState<string>("");
  const [talkingPoints, setTalkingPoints] = useState<string>("");
  const [introMessage, setIntroMessage] = useState<string>(
    "Hi everyone! I'm Odally attending on behalf of the presenter. I'll be sharing their material and taking notes for them today."
  );
  const [keywordAlerts, setKeywordAlerts] = useState<string>("");
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Load user's video library
  useEffect(() => {
    if (isOpen) {
      setLoadingVideos(true);
      fetch("/api/videos")
        .then((res) => (res.ok ? res.json() : { videos: [] }))
        .then((data) => setVideos(data.videos || []))
        .catch(() => {})
        .finally(() => setLoadingVideos(false));

      // If existing meeting is being edited, populate fields
      if (existingMeeting) {
        setMaterialType((existingMeeting.materialType as any) || "document");
        if (existingMeeting.documentUrl && existingMeeting.documentName) {
          setUploadedDoc({
            filename: existingMeeting.documentName,
            url: existingMeeting.documentUrl,
            size: 0,
          });
        }
        if (existingMeeting.videoId) {
          setSelectedVideo(existingMeeting.videoId);
        }
        if (existingMeeting.talkingPoints) {
          setTalkingPoints(existingMeeting.talkingPoints);
        }
        if (existingMeeting.introMessage) {
          setIntroMessage(existingMeeting.introMessage);
        }
        if (existingMeeting.keywordAlerts) {
          setKeywordAlerts(existingMeeting.keywordAlerts);
        }
      } else {
        setMaterialType("document");
        setUploadedDoc(null);
        setSelectedVideo("");
        setTalkingPoints("");
        setError(null);
      }
    }
  }, [isOpen, event, existingMeeting]);

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsUploadingDoc(true);
    setError(null);
    try {
      const res = await fetch(
        `/api/documents/upload?filename=${encodeURIComponent(file.name)}&mimeType=${encodeURIComponent(
          file.type
        )}`,
        {
          method: "POST",
          body: file,
        }
      );

      if (!res.ok) throw new Error("Document upload failed");
      const data = await res.json();
      setUploadedDoc({
        filename: data.document.filename,
        url: data.document.url,
        size: data.document.size,
      });

      if (data.document.extractedText) {
        setTalkingPoints((prev) => {
          const prefix = prev && prev.trim() ? `${prev}\n\n` : "";
          return `${prefix}[Document Content (${data.document.filename})]:\n${data.document.extractedText.slice(
            0,
            2500
          )}`;
        });
      }
    } catch (err: any) {
      console.error(err);
      setError("Failed to upload document. Please try again.");
    } finally {
      setIsUploadingDoc(false);
    }
  };

  const handleConfirmDispatch = async () => {
    if (!event) return;
    setIsSubmitting(true);
    setError(null);

    try {
      const payload: any = {
        eventId: event.id,
        materialType,
        videoId: materialType === "video" ? selectedVideo || null : null,
        documentUrl: materialType === "document" ? uploadedDoc?.url || null : null,
        documentName: materialType === "document" ? uploadedDoc?.filename || null : null,
        talkingPoints: talkingPoints.trim() || null,
        introMessage: introMessage.trim() || null,
        keywordAlerts: keywordAlerts.trim() || null,
      };

      const res = await fetch("/api/calendar/sync", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await res.json().catch(() => ({}));

      if (res.ok) {
        window.dispatchEvent(new Event("odally:credits-updated"));
        onSuccess(data.message || `Scheduled Odally for "${event.title}"!`);
        onClose();
      } else {
        setError(data.code === "INSUFFICIENT_CREDITS" ? "__INSUFFICIENT_CREDITS__" : data.error || "Could not schedule Odally for this meeting.");
      }
    } catch (err: any) {
      setError(err?.message || "Failed to dispatch Odally.");
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!event) return null;

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-xl max-h-[90vh] overflow-y-auto p-6 sm:p-7 rounded-2xl bg-white border-slate-200 shadow-xl">
        <DialogHeader className="space-y-2">
          <div className="flex items-center gap-2">
            <Badge className="bg-sky-50 text-sky-700 border-sky-200/80 hover:bg-sky-50 font-semibold text-[11px] px-2.5 py-0.5">
              Google Meet Call
            </Badge>
            {existingMeeting && (
              <Badge variant="outline" className="text-emerald-700 border-emerald-200 bg-emerald-50 text-[11px]">
                Already Dispatched
              </Badge>
            )}
          </div>

          <DialogTitle className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900">
            {existingMeeting ? "Update Materials for Odally" : "Dispatch Odally to Meeting"}
          </DialogTitle>

          <DialogDescription className="text-xs sm:text-sm text-slate-500">
            Choose what documents, presentations, or instructions Odally will present on your behalf.
          </DialogDescription>

          {/* Meeting Context Box */}
          <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-100 flex flex-col gap-1.5 mt-2">
            <p className="text-sm font-bold text-slate-900 truncate">{event.title}</p>
            <div className="flex items-center gap-4 text-xs text-slate-500 flex-wrap">
              <span className="flex items-center gap-1.5 font-medium text-slate-700">
                <Calendar className="h-3.5 w-3.5 text-slate-400" />
                {format(new Date(event.scheduledAt), "EEEE, MMM d, yyyy")}
              </span>
              <span className="flex items-center gap-1.5 font-medium text-slate-700">
                <Clock className="h-3.5 w-3.5 text-slate-400" />
                {formatTime(event.scheduledAt)}
              </span>
              {event.meetUrl && (
                <span className="text-sky-600 font-medium truncate max-w-[200px]">
                  {event.meetUrl.replace(/^https?:\/\//, "")}
                </span>
              )}
            </div>
          </div>
        </DialogHeader>

        {error && (
          <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700 font-medium flex items-center justify-between gap-3">
            <span>
              {error === "__INSUFFICIENT_CREDITS__"
                ? "Insufficient credits to dispatch Odally."
                : error}
            </span>
            {error === "__INSUFFICIENT_CREDITS__" && (
              <Link
                href="/dashboard/billing"
                onClick={onClose}
                className="shrink-0 font-bold underline text-red-800 hover:text-red-950"
              >
                Top up credits →
              </Link>
            )}
          </div>
        )}

        <div className="space-y-5 pt-1">
          {/* STEP 1: MATERIAL SELECTOR */}
          <div>
            <Label className="text-xs font-bold text-slate-800 uppercase tracking-wider mb-2.5 block">
              What should Odally present?
            </Label>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              <button
                type="button"
                onClick={() => setMaterialType("document")}
                className={cn(
                  "p-3 rounded-xl border text-left transition-all flex flex-col gap-1.5 cursor-pointer",
                  materialType === "document"
                    ? "border-sky-500 bg-sky-50/70 shadow-xs ring-1 ring-sky-500"
                    : "border-slate-200 hover:border-slate-300 bg-white"
                )}
              >
                <div
                  className={cn(
                    "w-7 h-7 rounded-lg flex items-center justify-center",
                    materialType === "document" ? "bg-sky-600 text-white" : "bg-slate-100 text-slate-600"
                  )}
                >
                  <FileText className="h-4 w-4" />
                </div>
                <span className="text-xs font-bold text-slate-900">Document</span>
                <span className="text-[10px] text-slate-500 leading-tight">PDF, Slide deck, or notes</span>
              </button>

              <button
                type="button"
                onClick={() => setMaterialType("video")}
                className={cn(
                  "p-3 rounded-xl border text-left transition-all flex flex-col gap-1.5 cursor-pointer",
                  materialType === "video"
                    ? "border-sky-500 bg-sky-50/70 shadow-xs ring-1 ring-sky-500"
                    : "border-slate-200 hover:border-slate-300 bg-white"
                )}
              >
                <div
                  className={cn(
                    "w-7 h-7 rounded-lg flex items-center justify-center",
                    materialType === "video" ? "bg-sky-600 text-white" : "bg-slate-100 text-slate-600"
                  )}
                >
                  <VideoIcon className="h-4 w-4" />
                </div>
                <span className="text-xs font-bold text-slate-900">Video</span>
                <span className="text-[10px] text-slate-500 leading-tight">Screen demo or walkthrough</span>
              </button>

              <button
                type="button"
                onClick={() => setMaterialType("notes")}
                className={cn(
                  "p-3 rounded-xl border text-left transition-all flex flex-col gap-1.5 cursor-pointer",
                  materialType === "notes"
                    ? "border-sky-500 bg-sky-50/70 shadow-xs ring-1 ring-sky-500"
                    : "border-slate-200 hover:border-slate-300 bg-white"
                )}
              >
                <div
                  className={cn(
                    "w-7 h-7 rounded-lg flex items-center justify-center",
                    materialType === "notes" ? "bg-sky-600 text-white" : "bg-slate-100 text-slate-600"
                  )}
                >
                  <MessageSquare className="h-4 w-4" />
                </div>
                <span className="text-xs font-bold text-slate-900">Talking Points</span>
                <span className="text-[10px] text-slate-500 leading-tight">Bullet points & agenda</span>
              </button>

              <button
                type="button"
                onClick={() => setMaterialType("none")}
                className={cn(
                  "p-3 rounded-xl border text-left transition-all flex flex-col gap-1.5 cursor-pointer",
                  materialType === "none"
                    ? "border-sky-500 bg-sky-50/70 shadow-xs ring-1 ring-sky-500"
                    : "border-slate-200 hover:border-slate-300 bg-white"
                )}
              >
                <div
                  className={cn(
                    "w-7 h-7 rounded-lg flex items-center justify-center",
                    materialType === "none" ? "bg-sky-600 text-white" : "bg-slate-100 text-slate-600"
                  )}
                >
                  <Headphones className="h-4 w-4" />
                </div>
                <span className="text-xs font-bold text-slate-900">Listen Only</span>
                <span className="text-[10px] text-slate-500 leading-tight">Take minutes & summary</span>
              </button>
            </div>
          </div>

          {/* DOCUMENT TAB */}
          {materialType === "document" && (
            <div className="space-y-3.5 p-4 rounded-xl border border-slate-200 bg-slate-50/40">
              <Label className="text-xs font-semibold text-slate-800">Upload Presentation File / Document</Label>
              <input
                type="file"
                ref={fileInputRef}
                onChange={handleFileUpload}
                accept=".pdf,.docx,.doc,.txt,.md,.pptx"
                className="hidden"
              />

              {uploadedDoc ? (
                <div className="flex items-center justify-between p-3.5 rounded-xl border border-sky-300 bg-sky-50/70">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-9 h-9 rounded-lg bg-sky-100 flex items-center justify-center text-sky-600 font-bold shrink-0">
                      <File className="h-5 w-5" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-slate-900 truncate">{uploadedDoc.filename}</p>
                      <p className="text-[11px] text-slate-500">
                        {uploadedDoc.size ? `${(uploadedDoc.size / 1024).toFixed(1)} KB • ` : ""}Ready for Odally
                      </p>
                    </div>
                  </div>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setUploadedDoc(null)}
                    className="h-7 text-xs text-red-600 hover:bg-red-50 hover:text-red-700 font-semibold"
                  >
                    Change
                  </Button>
                </div>
              ) : (
                <div
                  onClick={() => fileInputRef.current?.click()}
                  className="border-2 border-dashed border-slate-300 hover:border-sky-400 rounded-xl p-5 text-center cursor-pointer transition-all bg-white hover:bg-sky-50/30"
                >
                  <Upload className="h-6 w-6 text-slate-400 mx-auto mb-1.5" />
                  <p className="text-xs font-semibold text-slate-800">
                    {isUploadingDoc ? "Uploading document..." : "Click to select a document or slide deck"}
                  </p>
                  <p className="text-[11px] text-slate-400 mt-0.5">Supports PDF, DOCX, TXT, PPTX (up to 25MB)</p>
                </div>
              )}
            </div>
          )}

          {/* VIDEO TAB */}
          {materialType === "video" && (
            <div className="space-y-3 p-4 rounded-xl border border-slate-200 bg-slate-50/40">
              <div className="flex items-center justify-between">
                <Label className="text-xs font-semibold text-slate-800">Select Presentation Video</Label>
                <a
                  href="/dashboard/videos"
                  target="_blank"
                  rel="noreferrer"
                  className="text-[11px] text-sky-600 hover:underline flex items-center gap-1 font-medium"
                >
                  Upload new video <ExternalLink className="h-3 w-3" />
                </a>
              </div>

              {loadingVideos ? (
                <div className="py-6 flex items-center justify-center gap-2 text-xs text-slate-500">
                  <Loader2 className="h-4 w-4 animate-spin text-sky-500" />
                  Loading your video library...
                </div>
              ) : videos.length === 0 ? (
                <div className="text-center py-6 border-2 border-dashed border-slate-200 rounded-xl bg-white p-4">
                  <VideoIcon className="h-7 w-7 text-slate-300 mx-auto mb-1.5" />
                  <p className="text-xs text-slate-600 font-medium">No videos found in your library.</p>
                  <p className="text-[11px] text-slate-400 mt-0.5">
                    Upload a video in the Presentations tab to present during calls.
                  </p>
                  <Button
                    size="sm"
                    variant="outline"
                    className="mt-3 text-xs"
                    onClick={() => window.open("/dashboard/videos", "_blank")}
                  >
                    Upload Video in New Tab
                  </Button>
                </div>
              ) : (
                <div className="space-y-2 max-h-[200px] overflow-y-auto pr-1">
                  {videos.map((vid) => (
                    <button
                      key={vid.id}
                      type="button"
                      onClick={() => setSelectedVideo(vid.id)}
                      className={cn(
                        "w-full flex items-center justify-between p-3 rounded-xl border text-left transition-all",
                        selectedVideo === vid.id
                          ? "border-sky-500 bg-sky-50/80 shadow-2xs ring-1 ring-sky-500"
                          : "border-slate-200 hover:border-slate-300 bg-white"
                      )}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-8 h-8 rounded-lg bg-sky-100 text-sky-600 font-bold text-xs flex items-center justify-center shrink-0">
                          MP4
                        </div>
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-slate-900 truncate">{vid.title}</p>
                          <p className="text-[11px] text-slate-500">{vid.durationFormatted || "Video"} • Ready</p>
                        </div>
                      </div>
                      {selectedVideo === vid.id && <Check className="h-4 w-4 text-sky-600 shrink-0" />}
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* LISTEN ONLY / SILENT TAB */}
          {materialType === "none" && (
            <div className="p-4 rounded-xl border border-slate-200 bg-slate-50 text-center space-y-1.5">
              <p className="text-xs font-bold text-slate-800">Silent Attendance & Scribe Mode</p>
              <p className="text-xs text-slate-500 max-w-md mx-auto">
                Odally will join quietly, deliver your intro greeting, record the meeting, take automated notes, and
                email you a comprehensive summary after the call.
              </p>
            </div>
          )}

          {/* TALKING POINTS (Always useful for instructions) */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <Label htmlFor="talkingPoints" className="text-xs font-bold text-slate-800">
                Talking Points & Specific Instructions
              </Label>
              <span className="text-[11px] text-slate-400">Fed to AI agent</span>
            </div>
            <Textarea
              id="talkingPoints"
              rows={3}
              placeholder="e.g. Highlight our new pricing tiers, let John know the Q3 report is ready, and summarize the key action items."
              value={talkingPoints}
              onChange={(e) => setTalkingPoints(e.target.value)}
              className="text-xs leading-relaxed rounded-xl"
            />
          </div>

          {/* COLLAPSIBLE ADVANCED SETTINGS */}
          <div className="pt-1">
            <button
              type="button"
              onClick={() => setShowAdvanced(!showAdvanced)}
              className="text-xs font-semibold text-sky-600 hover:text-sky-700 flex items-center gap-1"
            >
              <Sparkles className="h-3.5 w-3.5" />
              {showAdvanced ? "Hide greeting & keyword options" : "Customize greeting & keyword alerts"}
            </button>

            {showAdvanced && (
              <div className="mt-3 p-4 rounded-xl border border-slate-200 bg-slate-50/50 space-y-3.5">
                <div className="space-y-1.5">
                  <Label htmlFor="introMessage" className="text-xs font-semibold text-slate-700">
                    Intro Greeting Message
                  </Label>
                  <Textarea
                    id="introMessage"
                    rows={2}
                    value={introMessage}
                    onChange={(e) => setIntroMessage(e.target.value)}
                    className="text-xs rounded-lg"
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="keywordAlerts" className="text-xs font-semibold text-slate-700">
                    Keyword Alerts (comma-separated)
                  </Label>
                  <input
                    id="keywordAlerts"
                    type="text"
                    placeholder="e.g. Ezekiel, Jeremiah, urgent, contract"
                    value={keywordAlerts}
                    onChange={(e) => setKeywordAlerts(e.target.value)}
                    className="w-full text-xs h-9 px-3 rounded-lg border border-slate-200 bg-white"
                  />
                  <p className="text-[10px] text-slate-400">
                    If any attendee speaks these words, Odally will flag it in your meeting summary.
                  </p>
                </div>
              </div>
            )}
          </div>
        </div>

        <DialogFooter className="flex flex-col-reverse sm:flex-row items-center justify-between gap-3 pt-4 border-t border-slate-100">
          <div className="flex items-center gap-3 w-full sm:w-auto justify-between sm:justify-start">
            <Button variant="ghost" size="sm" onClick={onClose} disabled={isSubmitting} className="text-xs">
              Cancel
            </Button>
            <span className="text-[11px] text-slate-400">1 credit/min live · 5 credits/AI summary</span>
          </div>
          <Button
            size="default"
            disabled={isSubmitting}
            onClick={handleConfirmDispatch}
            className="w-full sm:w-auto bg-slate-900 hover:bg-slate-800 text-white rounded-xl font-semibold shadow-xs flex items-center gap-2"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Scheduling Agent...
              </>
            ) : (
              <>
                <Sparkles className="h-4 w-4 text-sky-400" />
                {existingMeeting ? "Save & Update Odally" : "Confirm & Dispatch Odally"}
              </>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export default DispatchModal;
