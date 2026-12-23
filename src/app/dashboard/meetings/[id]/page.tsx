"use client";

import { unstable_noStore as noStore } from "next/cache";
noStore();

import React, { Suspense, useState, useEffect, useMemo, useCallback, useRef } from "react";
import Link from "next/link";
import toast from "react-hot-toast";
import { useParams, useRouter } from "next/navigation";
import {
  Video as VideoIcon,
  FileText,
  Sparkles,
  AlertTriangle,
  MessageSquare,
  Copy,
  Check,
  LogOut,
  ExternalLink,
  Clock,
  Send,
  ChevronDown,
  ChevronUp,
  Users,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { DashboardShell } from "@/components/layout/DashboardShell";
import { formatDate, formatTime, cn } from "@/lib/utils";

const statusLabels: Record<string, string> = {
  scheduled: "Scheduled",
  starting_soon: "Starting soon",
  launching: "Preparing",
  joining: "Joining",
  in_meeting: "In meeting",
  presenting: "Presenting",
  playing: "Presenting",
  monitoring: "Monitoring",
  completed: "Completed",
  failed: "Failed",
  cancelled: "Cancelled",
  running: "Running",
};

const ACTIVE_STATUSES = [
  "scheduled",
  "starting_soon",
  "launching",
  "joining",
  "running",
  "presenting",
  "playing",
  "in_meeting",
  "monitoring",
];
const LIVE_STATUSES = ["running", "joining", "launching", "presenting", "playing", "in_meeting", "monitoring"];

// How far through the lifecycle each status is, for the progress bar.
const STATUS_PROGRESS: Record<string, number> = {
  scheduled: 8,
  starting_soon: 20,
  launching: 34,
  joining: 52,
  in_meeting: 64,
  running: 64,
  presenting: 80,
  playing: 80,
  monitoring: 88,
  completed: 100,
  failed: 100,
  cancelled: 100,
};

type ExecEvent = {
  id: string;
  event: string;
  type: string;
  timestamp: string;
  details?: string | null;
};

interface Meeting {
  id: string;
  title: string;
  scheduledAt: string;
  timezone: string;
  status: string;
  durationMinutes?: number | null;
  creditsCharged?: number | null;
  summary?: string | null;
  mentions?: string | null;
  attendeeQuestions?: string | null;
  followUpDraft?: string | null;
  meetUrl?: string | null;
  videoId?: string | null;
  videoTitle?: string | null;
  videoDuration?: string | null;
  video?: { title?: string | null; durationFormatted?: string | null } | null;
  materialType?: string | null;
  documentName?: string | null;
  documentUrl?: string | null;
  talkingPoints?: string | null;
  introMessage?: string | null;
  keywordAlerts?: string | null;
  executionEvents?: ExecEvent[];
}

type ParsedSummary = { bullets?: string[]; actionItems?: string[]; attendees?: string[] };
type ParsedMention = { keyword: string; speaker?: string; timestamp: string; context: string };
type ParsedQuestion = { id: string; author: string; question: string; timestamp: string };

type SectionKey = "summary" | "mentions" | "questions" | "email" | "materials" | "execution";

/** A small promise-based confirm rendered as a toast, replacing the native confirm() dialog. */
function confirmToast(message: string, confirmLabel = "Confirm"): Promise<boolean> {
  return new Promise((resolve) => {
    toast(
      (t) => (
        <div className="flex flex-col gap-2.5">
          <span className="text-sm text-slate-800">{message}</span>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              className="rounded-md border border-slate-200 px-3 py-1 text-xs font-medium text-slate-600 hover:bg-slate-50"
              onClick={() => {
                toast.dismiss(t.id);
                resolve(false);
              }}
            >
              Cancel
            </button>
            <button
              type="button"
              className="rounded-md bg-red-600 px-3 py-1 text-xs font-semibold text-white hover:bg-red-700"
              onClick={() => {
                toast.dismiss(t.id);
                resolve(true);
              }}
            >
              {confirmLabel}
            </button>
          </div>
        </div>
      ),
      { duration: 12000 }
    );
  });
}

/** Reusable, accessible collapsible section. The whole header toggles via an overlay button
 *  (so header action buttons stay separate buttons — no invalid nested-button markup). */
function AccordionSection({
  sectionId,
  open,
  onToggle,
  icon,
  title,
  badge,
  description,
  actions,
  preview,
  children,
}: {
  sectionId: string;
  open: boolean;
  onToggle: () => void;
  icon: React.ReactNode;
  title: string;
  badge?: React.ReactNode;
  description?: string;
  actions?: React.ReactNode;
  preview?: React.ReactNode;
  children: React.ReactNode;
}) {
  const panelId = `acc-panel-${sectionId}`;
  return (
    <Card className="border-slate-200/80 bg-white shadow-xs rounded-xl overflow-hidden transition-all duration-200">
      <div className="relative">
        {/* Full-header toggle sits behind the content; non-interactive content lets clicks through. */}
        <button
          type="button"
          aria-expanded={open}
          aria-controls={panelId}
          onClick={onToggle}
          className="absolute inset-0 z-0 h-full w-full rounded-t-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-sky-400"
        >
          <span className="sr-only">{open ? "Collapse" : "Expand"} {title}</span>
        </button>
        <div className="pointer-events-none relative z-[1] p-4 sm:p-5">
          <div className="flex items-center justify-between gap-3">
            <div className="flex min-w-0 items-center gap-3">
              {icon}
              <div className="min-w-0">
                <div className="flex min-w-0 items-center gap-2">
                  <h3 className="truncate text-base font-semibold text-slate-900">{title}</h3>
                  {badge}
                </div>
                {description && <p className="mt-0.5 truncate text-xs text-slate-500">{description}</p>}
              </div>
            </div>
            <div className="flex shrink-0 items-center gap-2">
              {actions && <div className="pointer-events-auto flex items-center gap-2">{actions}</div>}
              <span className="pointer-events-none flex h-7 w-7 items-center justify-center rounded-md text-slate-400">
                <ChevronDown className={cn("h-4 w-4 transition-transform duration-200", open && "rotate-180")} />
              </span>
            </div>
          </div>
          {!open && preview}
        </div>
      </div>
      {open && (
        <div id={panelId} role="region" aria-label={title} className="border-t border-slate-100">
          {children}
        </div>
      )}
    </Card>
  );
}

function MeetingDetailSkeleton() {
  return (
    <div className="meeting-detail-page mx-auto max-w-6xl space-y-6 pb-12" aria-busy="true">
      <div className="flex flex-col gap-3 border-b border-slate-200 pb-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="space-y-2">
          <div className="h-7 w-56 animate-pulse rounded-md bg-slate-200" />
          <div className="h-3 w-72 animate-pulse rounded bg-slate-100" />
        </div>
        <div className="h-7 w-24 animate-pulse rounded-full bg-slate-100" />
      </div>
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="space-y-4 lg:col-span-2">
          {[0, 1, 2].map((i) => (
            <div key={i} className="h-20 animate-pulse rounded-xl border border-slate-200/80 bg-white" />
          ))}
        </div>
        <div className="space-y-6">
          <div className="h-40 animate-pulse rounded-xl border border-slate-200/80 bg-white" />
          <div className="h-48 animate-pulse rounded-xl border border-slate-200/80 bg-white" />
        </div>
      </div>
    </div>
  );
}

function MeetingDetailContent() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const [meeting, setMeeting] = useState<Meeting | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [notFound, setNotFound] = useState(false);
  const [copiedDraft, setCopiedDraft] = useState(false);
  const [generatingSummary, setGeneratingSummary] = useState(false);
  const [isLeaving, setIsLeaving] = useState(false);
  const [collapsedSections, setCollapsedSections] = useState<Record<SectionKey, boolean>>({
    summary: true,
    mentions: true,
    questions: true,
    email: true,
    materials: true,
    execution: true,
  });
  const initialised = useRef(false);

  const toggleSection = (section: SectionKey) => {
    setCollapsedSections((prev) => ({ ...prev, [section]: !prev[section] }));
  };

  const allCollapsed = Object.values(collapsedSections).every(Boolean);

  const toggleAllSections = () => {
    const nextVal = !allCollapsed;
    setCollapsedSections({
      summary: nextVal,
      mentions: nextVal,
      questions: nextVal,
      email: nextVal,
      materials: nextVal,
      execution: nextVal,
    });
  };

  const fetchMeeting = useCallback(
    async ({ silent = false }: { silent?: boolean } = {}) => {
      if (!params?.id) return;
      if (!silent) setLoading(true);
      try {
        const res = await fetch(`/api/meetings/${params.id}`);
        if (res.status === 404) {
          setNotFound(true);
          setMeeting(null);
          return;
        }
        if (!res.ok) {
          if (!silent) setLoadError(true);
          return;
        }
        const data: Meeting = await res.json();
        setLoadError(false);
        setNotFound(false);
        setMeeting(data);

        // On first load, open the sections that matter for this meeting's state.
        if (!initialised.current) {
          initialised.current = true;
          const live = LIVE_STATUSES.includes(data.status);
          const hasSummary = Boolean(data.summary);
          setCollapsedSections({
            summary: !(hasSummary || data.status === "completed"),
            mentions: true,
            questions: true,
            email: true,
            materials: true,
            execution: !live,
          });
        }
      } catch (err) {
        console.error(err);
        if (!silent) setLoadError(true);
      } finally {
        if (!silent) setLoading(false);
      }
    },
    [params?.id]
  );

  useEffect(() => {
    fetchMeeting();
  }, [fetchMeeting]);

  // Poll while the meeting is active so status, log, progress and summary stay live.
  useEffect(() => {
    if (!meeting || !ACTIVE_STATUSES.includes(meeting.status)) return;
    const timer = setInterval(() => fetchMeeting({ silent: true }), 7000);
    return () => clearInterval(timer);
  }, [meeting?.status, fetchMeeting]);

  const handleGenerateSummary = async () => {
    if (!meeting?.id) return;
    setGeneratingSummary(true);
    try {
      const res = await fetch(`/api/meetings/${meeting.id}/generate-summary`, { method: "POST" });
      if (res.ok) {
        window.dispatchEvent(new Event("odally:credits-updated"));
        toast.success("AI summary generated.");
        fetchMeeting({ silent: true });
      } else {
        const data = await res.json().catch(() => ({}));
        if (res.status === 402 || data.code === "INSUFFICIENT_CREDITS") {
          toast(
            (t) => (
              <div className="flex flex-col gap-2.5">
                <span className="text-sm text-slate-800">
                  {data.error || "Insufficient credits for an AI summary."}
                </span>
                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    className="rounded-md border border-slate-200 px-3 py-1 text-xs font-medium text-slate-600 hover:bg-slate-50"
                    onClick={() => toast.dismiss(t.id)}
                  >
                    Not now
                  </button>
                  <button
                    type="button"
                    className="rounded-md bg-sky-600 px-3 py-1 text-xs font-semibold text-white hover:bg-sky-700"
                    onClick={() => {
                      toast.dismiss(t.id);
                      router.push("/dashboard/billing");
                    }}
                  >
                    Top up credits
                  </button>
                </div>
              </div>
            ),
            { duration: 10000 }
          );
        } else {
          toast.error("Couldn't generate the summary. Please try again.");
        }
      }
    } catch (e) {
      console.error(e);
      toast.error("Couldn't generate the summary. Please try again.");
    } finally {
      setGeneratingSummary(false);
    }
  };

  const handleLeaveMeeting = async () => {
    if (!meeting?.id) return;
    const ok = await confirmToast("Pull the agent out of the meeting now?", "Disconnect");
    if (!ok) return;
    setIsLeaving(true);
    try {
      const res = await fetch(`/api/meetings/${meeting.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "leave" }),
      });
      if (res.ok) {
        window.dispatchEvent(new Event("odally:credits-updated"));
        toast.success("Agent disconnected from the meeting.");
        await handleGenerateSummary();
        fetchMeeting({ silent: true });
      } else {
        toast.error("Couldn't disconnect the agent. Please try again.");
      }
    } catch (e) {
      console.error(e);
      toast.error("Couldn't disconnect the agent. Please try again.");
    } finally {
      setIsLeaving(false);
    }
  };

  const copyToClipboard = async (text: string) => {
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(text);
      } else {
        const ta = document.createElement("textarea");
        ta.value = text;
        ta.style.position = "fixed";
        ta.style.opacity = "0";
        document.body.appendChild(ta);
        ta.focus();
        ta.select();
        document.execCommand("copy");
        document.body.removeChild(ta);
      }
      setCopiedDraft(true);
      toast.success("Draft copied to clipboard.");
      setTimeout(() => setCopiedDraft(false), 2500);
    } catch {
      toast.error("Couldn't copy — please select the text and copy manually.");
    }
  };

  // Parse AI intelligence fields (memoized so they don't re-parse on every render).
  const parsedSummary = useMemo<ParsedSummary | null>(() => {
    if (!meeting?.summary) return null;
    try {
      return JSON.parse(meeting.summary) as ParsedSummary;
    } catch {
      return { bullets: [meeting.summary] };
    }
  }, [meeting?.summary]);

  const parsedMentions = useMemo<ParsedMention[]>(() => {
    if (!meeting?.mentions) return [];
    try {
      const raw = JSON.parse(meeting.mentions);
      return Array.isArray(raw) ? (raw as ParsedMention[]) : [];
    } catch {
      return [];
    }
  }, [meeting?.mentions]);

  const parsedQuestions = useMemo<ParsedQuestion[]>(() => {
    if (!meeting?.attendeeQuestions) return [];
    try {
      const raw = JSON.parse(meeting.attendeeQuestions);
      if (!Array.isArray(raw)) return [];
      return raw.map((item: unknown, idx: number) => {
        if (typeof item === "string") {
          const colonIdx = item.indexOf(":");
          if (colonIdx > 0) {
            return { id: `q-${idx}`, author: item.slice(0, colonIdx).trim(), question: item.slice(colonIdx + 1).trim(), timestamp: "" };
          }
          return { id: `q-${idx}`, author: "Attendee", question: item, timestamp: "" };
        }
        const obj = item as Record<string, string>;
        return {
          id: obj.id || `q-${idx}`,
          author: obj.author || obj.speaker || "Attendee",
          question: obj.question || obj.text || "",
          timestamp: obj.timestamp || "",
        };
      });
    } catch {
      return [];
    }
  }, [meeting?.attendeeQuestions]);

  const identifiedAttendees = useMemo(() => {
    const map = new Map<string, string>();
    const addName = (name?: string) => {
      if (!name) return;
      const trimmed = name.trim();
      if (!trimmed) return;
      const lower = trimmed.toLowerCase();
      if (
        lower === "you" ||
        lower.includes("odally") ||
        lower === "system" ||
        lower === "presenter" ||
        lower === "the presenter"
      ) {
        return;
      }
      if (!map.has(lower)) map.set(lower, trimmed);
    };
    parsedSummary?.attendees?.forEach(addName);
    parsedQuestions.forEach((q) => addName(q.author));
    parsedMentions.forEach((m) => addName(m.speaker));
    return Array.from(map.values());
  }, [parsedSummary, parsedQuestions, parsedMentions]);

  if (loading) {
    return (
      <DashboardShell>
        <MeetingDetailSkeleton />
      </DashboardShell>
    );
  }

  if (loadError) {
    return (
      <DashboardShell>
        <div className="py-12 text-center">
          <h1 className="text-xl font-bold text-slate-900">Couldn&apos;t load this meeting</h1>
          <p className="mt-1 text-sm text-slate-500">Something went wrong reaching the server.</p>
          <div className="mt-4 flex items-center justify-center gap-2">
            <Button size="sm" onClick={() => fetchMeeting()}>
              Try again
            </Button>
            <Link href="/dashboard/meetings">
              <Button size="sm" variant="outline">
                Back to meetings
              </Button>
            </Link>
          </div>
        </div>
      </DashboardShell>
    );
  }

  if (notFound || !meeting) {
    return (
      <DashboardShell>
        <div className="detail-empty py-12 text-center">
          <h1 className="text-xl font-bold text-slate-900">Meeting not found</h1>
          <p className="mt-1 text-sm text-slate-500">This meeting may have been removed.</p>
          <Link href="/dashboard/meetings" className="mt-4 inline-block">
            <Button size="sm">Back to meetings</Button>
          </Link>
        </div>
      </DashboardShell>
    );
  }

  const timeline = meeting.executionEvents ?? [];
  const active = ACTIVE_STATUSES.includes(meeting.status);
  const isLive = LIVE_STATUSES.includes(meeting.status);
  const status = statusLabels[meeting.status] || meeting.status;
  const progressValue = STATUS_PROGRESS[meeting.status] ?? (active ? 40 : 100);

  return (
    <DashboardShell>
      <div className="meeting-detail-page mx-auto max-w-6xl space-y-6 pb-12">
        {/* Top Header */}
        <div className="flex flex-col gap-3 border-b border-slate-200 pb-4 sm:flex-row sm:items-start sm:justify-between sm:gap-4">
          <div className="min-w-0">
            <h1 className="text-xl! font-bold leading-tight tracking-tight text-slate-900 break-words sm:text-2xl!">
              {meeting.title}
            </h1>
            <p className="mt-1.5 flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-xs text-slate-500">
              <span>{formatDate(meeting.scheduledAt)}</span>
              <span className="text-slate-300">·</span>
              <span>
                {formatTime(meeting.scheduledAt)} ({meeting.timezone})
              </span>
              {typeof meeting.durationMinutes === "number" && (
                <>
                  <span className="text-slate-300">·</span>
                  <span>{meeting.durationMinutes} min</span>
                </>
              )}
              {typeof meeting.creditsCharged === "number" && meeting.creditsCharged > 0 && (
                <>
                  <span className="text-slate-300">·</span>
                  <span>{meeting.creditsCharged} credits used</span>
                </>
              )}
            </p>
          </div>
          <div className="flex items-center gap-2 sm:shrink-0 sm:gap-2.5">
            {isLive && (
              <Button
                variant="destructive"
                size="sm"
                onClick={handleLeaveMeeting}
                disabled={isLeaving}
                className="h-9 gap-1.5 shadow-sm"
              >
                <LogOut className="h-3.5 w-3.5" />
                {isLeaving ? (
                  "Disconnecting..."
                ) : (
                  <>
                    <span className="sm:hidden">Leave</span>
                    <span className="hidden sm:inline">Disconnect Agent (Leave)</span>
                  </>
                )}
              </Button>
            )}
            <span
              className={cn(
                "inline-flex items-center gap-2 whitespace-nowrap rounded-full border px-3 py-1.5 text-xs font-semibold ring-1 ring-inset",
                meeting.status === "failed"
                  ? "border-red-100 bg-red-50 text-red-700 ring-red-100"
                  : meeting.status === "completed"
                  ? "border-emerald-100 bg-emerald-50 text-emerald-700 ring-emerald-100"
                  : "border-sky-100 bg-sky-50 text-sky-700 ring-sky-100"
              )}
            >
              <span className="relative flex h-2 w-2">
                {isLive && (
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-current opacity-60" />
                )}
                <span className="relative inline-flex h-2 w-2 rounded-full bg-current" />
              </span>
              {status}
            </span>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          {/* Main Column */}
          <div className="space-y-4 lg:col-span-2">
            {/* Quick Accordion Toolbar */}
            <div className="flex items-center justify-between gap-2 px-1 py-0.5">
              <div className="flex min-w-0 items-center gap-2">
                <span className="truncate text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Session Intelligence &amp; Briefing
                </span>
                <Badge variant="neutral" className="hidden bg-slate-100 text-[10px] font-medium text-slate-500 sm:inline-flex">
                  Collapsible sections
                </Badge>
              </div>
              <Button
                variant="ghost"
                size="sm"
                onClick={toggleAllSections}
                className="h-7 gap-1.5 px-2 text-xs text-slate-600 hover:text-slate-900"
              >
                {allCollapsed ? (
                  <>
                    <ChevronDown className="h-3.5 w-3.5" />
                    Expand All
                  </>
                ) : (
                  <>
                    <ChevronUp className="h-3.5 w-3.5" />
                    Collapse All
                  </>
                )}
              </Button>
            </div>

            {/* 1. POST-MEETING AI SUMMARY & ACTION ITEMS */}
            {(meeting.status === "completed" || meeting.summary) && (
              <AccordionSection
                sectionId="summary"
                open={!collapsedSections.summary}
                onToggle={() => toggleSection("summary")}
                icon={
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600">
                    <Sparkles className="h-4 w-4" />
                  </div>
                }
                title="Post-Meeting Executive Summary"
                badge={
                  identifiedAttendees.length > 0 ? (
                    <Badge variant="outline" className="shrink-0 whitespace-nowrap border-indigo-200 bg-indigo-50/70 text-[11px] font-normal text-indigo-700">
                      <Users className="mr-1 inline h-3 w-3" />
                      {identifiedAttendees.length} {identifiedAttendees.length === 1 ? "participant" : "participants"}
                    </Badge>
                  ) : undefined
                }
                description="Key takeaways, attendee discussion highlights, and action items."
                actions={
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={handleGenerateSummary}
                    disabled={generatingSummary}
                    className="h-8 px-2.5 text-xs text-slate-600 hover:bg-indigo-50 hover:text-indigo-600"
                  >
                    {generatingSummary ? "Refreshing..." : "Re-generate"}
                  </Button>
                }
                preview={
                  parsedSummary ? (
                    <div className="mt-3 flex items-center gap-2 border-t border-slate-100 pt-3 text-xs text-slate-500">
                      <span className="shrink-0 font-semibold text-slate-700">Preview:</span>
                      <span className="truncate italic text-slate-600">
                        {parsedSummary.bullets?.[0] || "Click to view full executive summary"}
                      </span>
                      <span className="ml-auto shrink-0 text-[11px] font-medium text-indigo-600">Click to view</span>
                    </div>
                  ) : undefined
                }
              >
                <div className="space-y-5 p-4 pt-4 sm:p-5">
                  {parsedSummary ? (
                    <>
                      {identifiedAttendees.length > 0 && (
                        <div className="rounded-xl border border-slate-200/80 bg-slate-50/80 p-3.5">
                          <div className="mb-2.5 flex items-center justify-between">
                            <div className="flex items-center gap-1.5">
                              <Users className="h-3.5 w-3.5 text-indigo-600" />
                              <span className="text-xs font-semibold uppercase tracking-wider text-slate-700">
                                Identified Attendees &amp; Speakers ({identifiedAttendees.length})
                              </span>
                            </div>
                            <span className="text-[11px] text-slate-400">Captured in call</span>
                          </div>
                          <div className="flex flex-wrap gap-2">
                            {identifiedAttendees.map((name, i) => {
                              const initials = name
                                .split(" ")
                                .filter(Boolean)
                                .map((p) => p[0])
                                .slice(0, 2)
                                .join("")
                                .toUpperCase();
                              return (
                                <div
                                  key={i}
                                  className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-800 shadow-2xs"
                                >
                                  <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-indigo-100 text-[10px] font-bold text-indigo-700">
                                    {initials || "P"}
                                  </span>
                                  <span>{name}</span>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      )}

                      <div className="space-y-2.5">
                        <p className="text-xs font-semibold uppercase tracking-wider text-slate-600">
                          Executive Highlights &amp; Discussions
                        </p>
                        <div className="space-y-2">
                          {parsedSummary.bullets?.map((b, i) => (
                            <div
                              key={i}
                              className="flex items-start gap-3 rounded-xl border border-slate-200/70 bg-slate-50/60 p-3.5 text-sm leading-relaxed text-slate-800"
                            >
                              <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md bg-indigo-50 text-xs font-semibold text-indigo-600">
                                {i + 1}
                              </span>
                              <div className="flex-1">{b}</div>
                            </div>
                          ))}
                        </div>
                      </div>

                      {parsedSummary.actionItems && parsedSummary.actionItems.length > 0 && (
                        <div className="space-y-2.5 border-t border-slate-100 pt-2">
                          <p className="text-xs font-semibold uppercase tracking-wider text-slate-600">
                            Next Steps &amp; Action Items
                          </p>
                          <div className="space-y-2">
                            {parsedSummary.actionItems.map((act, i) => (
                              <div
                                key={i}
                                className="flex items-start gap-3 rounded-xl border border-emerald-200/60 bg-emerald-50/40 p-3.5 text-sm text-slate-800"
                              >
                                <div className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-xs font-bold text-emerald-700">
                                  <Check className="h-3 w-3" strokeWidth={3} />
                                </div>
                                <div className="flex-1 font-medium leading-relaxed">{act}</div>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                    </>
                  ) : (
                    <div className="py-6 text-center">
                      <p className="mb-3 text-sm text-slate-500">No summary generated yet for this session.</p>
                      <Button
                        size="sm"
                        onClick={handleGenerateSummary}
                        disabled={generatingSummary}
                        className="bg-indigo-600 text-white shadow-xs hover:bg-indigo-700"
                      >
                        <Sparkles className="mr-1.5 h-3.5 w-3.5" />
                        Generate AI Summary Now
                      </Button>
                    </div>
                  )}
                </div>
              </AccordionSection>
            )}

            {/* 2. NAME & KEYWORD ALERTS */}
            {parsedMentions.length > 0 && (
              <AccordionSection
                sectionId="mentions"
                open={!collapsedSections.mentions}
                onToggle={() => toggleSection("mentions")}
                icon={
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-amber-50 text-amber-600">
                    <AlertTriangle className="h-4 w-4" />
                  </div>
                }
                title="Name & Keyword Alerts"
                badge={
                  <Badge variant="outline" className="shrink-0 whitespace-nowrap border-amber-200 bg-amber-50/70 text-[11px] font-normal text-amber-700">
                    {parsedMentions.length} {parsedMentions.length === 1 ? "alert" : "alerts"}
                  </Badge>
                }
                description="Times you, your project, or monitored keywords were spoken."
              >
                <div className="space-y-2.5 p-4 pt-4 sm:p-5">
                  {parsedMentions.map((m, idx) => (
                    <div
                      key={idx}
                      className="flex flex-col justify-between gap-3 rounded-xl border border-slate-200/80 bg-slate-50/70 p-3.5 shadow-2xs sm:flex-row sm:items-start"
                    >
                      <div className="flex-1 space-y-1.5">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="rounded bg-amber-100 px-2 py-0.5 text-xs font-semibold text-amber-800">{m.keyword}</span>
                          {m.speaker && (
                            <span className="text-xs font-medium text-slate-700">
                              Spoken by <strong className="font-semibold text-slate-900">{m.speaker}</strong>
                            </span>
                          )}
                          <span className="text-xs text-slate-400">· {m.timestamp}</span>
                        </div>
                        <p className="border-l-2 border-amber-300 pl-3 text-sm italic text-slate-800">&ldquo;{m.context}&rdquo;</p>
                      </div>
                      <Badge variant="outline" className="shrink-0 self-start whitespace-nowrap border-amber-300 text-[11px] text-amber-700">
                        Attention
                      </Badge>
                    </div>
                  ))}
                </div>
              </AccordionSection>
            )}

            {/* 3. QUESTIONS FROM ATTENDEES */}
            {parsedQuestions.length > 0 && (
              <AccordionSection
                sectionId="questions"
                open={!collapsedSections.questions}
                onToggle={() => toggleSection("questions")}
                icon={
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-sky-50 text-sky-600">
                    <MessageSquare className="h-4 w-4" />
                  </div>
                }
                title="Questions from Attendees"
                badge={
                  <Badge variant="outline" className="shrink-0 whitespace-nowrap border-sky-200 bg-sky-50/70 text-[11px] font-normal text-sky-700">
                    {parsedQuestions.length} {parsedQuestions.length === 1 ? "question" : "questions"}
                  </Badge>
                }
                description="Captured from spoken questions and Google Meet chat during the call."
              >
                <div className="space-y-2.5 p-4 pt-4 sm:p-5">
                  {parsedQuestions.map((q) => {
                    const initials = q.author
                      .split(" ")
                      .filter(Boolean)
                      .map((p) => p[0])
                      .slice(0, 2)
                      .join("")
                      .toUpperCase();
                    return (
                      <div key={q.id} className="flex items-start gap-3 rounded-xl border border-slate-200/80 bg-slate-50/60 p-3.5">
                        <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-sky-100 text-xs font-bold text-sky-700">
                          {initials || "Q"}
                        </span>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2">
                            <span className="text-xs font-bold text-slate-900">{q.author}</span>
                            {q.timestamp && <span className="text-[11px] text-slate-400">{q.timestamp}</span>}
                          </div>
                          <p className="mt-1 text-sm leading-relaxed text-slate-800">{q.question}</p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </AccordionSection>
            )}

            {/* 4. FOLLOW-UP EMAIL DRAFT */}
            {meeting.followUpDraft && (
              <AccordionSection
                sectionId="email"
                open={!collapsedSections.email}
                onToggle={() => toggleSection("email")}
                icon={
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600">
                    <Send className="h-4 w-4" />
                  </div>
                }
                title="One-Click Follow-Up Email"
                badge={
                  <Badge variant="outline" className="shrink-0 whitespace-nowrap border-emerald-200 bg-emerald-50/70 text-[11px] font-normal text-emerald-700">
                    Ready to send
                  </Badge>
                }
                description="Pre-written draft addressing recap points and attendees by name."
                actions={
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => copyToClipboard(meeting.followUpDraft as string)}
                    className="h-8 gap-1.5 text-xs font-semibold"
                  >
                    {copiedDraft ? (
                      <>
                        <Check className="h-3.5 w-3.5 text-emerald-600" />
                        <span className="text-emerald-600">Copied!</span>
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5" />
                        Copy Draft
                      </>
                    )}
                  </Button>
                }
              >
                <div className="p-4 pt-4 sm:p-5">
                  <pre className="whitespace-pre-wrap rounded-xl border border-slate-200/80 bg-slate-50/80 p-4 font-sans text-xs leading-relaxed text-slate-800">
                    {meeting.followUpDraft}
                  </pre>
                </div>
              </AccordionSection>
            )}

            {/* 5. MEETING MATERIALS */}
            <AccordionSection
              sectionId="materials"
              open={!collapsedSections.materials}
              onToggle={() => toggleSection("materials")}
              icon={
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600">
                  <FileText className="h-4 w-4" />
                </div>
              }
              title="Agent Brief & Materials Fed"
              badge={
                <Badge variant="outline" className="shrink-0 whitespace-nowrap border-slate-200 bg-slate-50 text-[11px] font-normal text-slate-600">
                  {meeting.videoId ? "Video presentation" : meeting.documentName ? "Document attached" : "Notes & Brief"}
                </Badge>
              }
              description="The presentation, document, or instructions given to the agent."
            >
              <div className="space-y-4 p-4 pt-4 sm:p-5">
                <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-3.5">
                  <p className="mb-1 text-xs font-semibold uppercase tracking-wider text-slate-500">
                    Polite Announcement Spoken Upon Joining
                  </p>
                  <p className="text-xs italic text-slate-800">
                    &ldquo;{meeting.introMessage || "Hi everyone! I'm Odally here on behalf of the presenter. I'll be sharing their material and taking notes for them today."}&rdquo;
                  </p>
                </div>

                {meeting.documentName && (
                  <div className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50/40 p-3.5">
                    <div className="flex items-center gap-3">
                      <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600">
                        <FileText className="h-5 w-5" />
                      </div>
                      <div>
                        <p className="text-sm font-semibold text-slate-900">{meeting.documentName}</p>
                        <p className="text-xs text-slate-500">Document fed to the agent</p>
                      </div>
                    </div>
                    {meeting.documentUrl && (
                      <a href={meeting.documentUrl} target="_blank" rel="noreferrer">
                        <Button variant="outline" size="sm" className="h-8 text-xs">
                          <ExternalLink className="mr-1 h-3.5 w-3.5" /> View File
                        </Button>
                      </a>
                    )}
                  </div>
                )}

                {meeting.talkingPoints && (
                  <div className="rounded-xl border border-slate-200 bg-white p-3.5">
                    <p className="mb-1 text-xs font-semibold uppercase tracking-wider text-slate-500">
                      Talking Points &amp; Instructions
                    </p>
                    <p className="whitespace-pre-wrap text-xs text-slate-700">{meeting.talkingPoints}</p>
                  </div>
                )}

                {meeting.videoId && (
                  <div className="flex items-center gap-4 rounded-xl border border-slate-200 bg-slate-50/40 p-3.5">
                    <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-slate-100 text-slate-500">
                      <VideoIcon className="h-6 w-6" />
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-slate-900">
                        {meeting.video?.title || meeting.videoTitle || "Video Presentation"}
                      </p>
                      <p className="mt-0.5 text-xs text-slate-500">
                        {meeting.video?.durationFormatted || meeting.videoDuration || "Presentation video"}
                      </p>
                    </div>
                  </div>
                )}

                {!meeting.documentName && !meeting.talkingPoints && !meeting.videoId && (
                  <p className="text-xs text-slate-400">
                    Silent attendee mode — agent joined to take notes and monitor discussion.
                  </p>
                )}
              </div>
            </AccordionSection>

            {/* 6. EXECUTION LOG */}
            <AccordionSection
              sectionId="execution"
              open={!collapsedSections.execution}
              onToggle={() => toggleSection("execution")}
              icon={
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-700">
                  <Clock className="h-4 w-4" />
                </div>
              }
              title="Execution Log"
              badge={
                <Badge variant="outline" className="shrink-0 whitespace-nowrap border-slate-200 bg-slate-50 text-[11px] font-normal text-slate-600">
                  {timeline.length} {timeline.length === 1 ? "event" : "events"}
                </Badge>
              }
              description="Live step-by-step audit of the agent's actions."
            >
              <div className="p-4 pt-4 sm:p-5">
                <div className="relative space-y-0">
                  <div className="absolute bottom-2 left-3 top-2 w-px bg-slate-200" />
                  {timeline.length ? (
                    timeline.map((item) => {
                      const tone =
                        item.type === "error" ? "red" : item.type === "success" ? "emerald" : "sky";
                      return (
                        <div key={item.id} className="relative flex gap-4 pb-4">
                          <div
                            className={cn(
                              "relative z-10 flex h-6 w-6 shrink-0 items-center justify-center rounded-full",
                              tone === "red" ? "bg-red-100" : tone === "emerald" ? "bg-emerald-100" : "bg-sky-50"
                            )}
                          >
                            <div
                              className={cn(
                                "h-2 w-2 rounded-full",
                                tone === "red" ? "bg-red-500" : tone === "emerald" ? "bg-emerald-500" : "bg-sky-500"
                              )}
                            />
                          </div>
                          <div className="flex-1">
                            <p className="text-sm font-medium text-slate-900">{item.event}</p>
                            {item.details && <p className="mt-0.5 text-xs text-slate-500">{item.details}</p>}
                            <p className="mt-0.5 text-xs text-slate-400">{formatTime(item.timestamp)}</p>
                          </div>
                        </div>
                      );
                    })
                  ) : (
                    <div className="detail-timeline-empty py-4 text-center">
                      <p className="text-sm font-medium text-slate-500">{status}</p>
                      <span className="text-xs text-slate-400">
                        {formatDate(meeting.scheduledAt)} · {formatTime(meeting.scheduledAt)}
                      </span>
                    </div>
                  )}
                </div>
              </div>
            </AccordionSection>
          </div>

          {/* Right Sidebar Column */}
          <div className="space-y-6">
            {/* Live Status Card */}
            <Card className="border-slate-200/80 p-5 shadow-sm">
              <h2 className="mb-4 text-base font-semibold text-slate-900">Session Status</h2>
              <div className="space-y-4">
                <div className="flex items-center gap-2.5">
                  <div
                    className={cn(
                      "h-2.5 w-2.5 rounded-full",
                      meeting.status === "failed"
                        ? "bg-red-500"
                        : meeting.status === "completed"
                        ? "bg-emerald-500"
                        : "bg-sky-500",
                      isLive && "animate-pulse"
                    )}
                  />
                  <span className="text-sm font-semibold text-slate-900">
                    {meeting.status === "failed"
                      ? "Agent encountered an error"
                      : meeting.status === "completed"
                      ? "Meeting completed successfully"
                      : `${status}${isLive ? " · live" : active ? " · queued" : ""}`}
                  </span>
                </div>
                <div className="space-y-1.5">
                  <div className="flex justify-between text-xs text-slate-500">
                    <span>Progress</span>
                    <span>{isLive ? "In progress" : active ? "Queued" : meeting.status === "completed" ? "Finished" : "Ended"}</span>
                  </div>
                  <Progress value={progressValue} className="h-1.5" />
                </div>
                {meeting.meetUrl && (
                  <a href={meeting.meetUrl} target="_blank" rel="noreferrer" className="block w-full">
                    <Button size="sm" className="w-full bg-sky-600 text-xs font-semibold text-white shadow-xs hover:bg-sky-700">
                      <ExternalLink className="mr-1.5 h-3.5 w-3.5" /> Open Google Meet
                    </Button>
                  </a>
                )}
                {isLive && (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={handleLeaveMeeting}
                    disabled={isLeaving}
                    className="w-full border-red-200 text-xs text-red-600 hover:bg-red-50"
                  >
                    Disconnect Agent
                  </Button>
                )}
              </div>
            </Card>

            {/* Connection Info */}
            <Card className="border-slate-200/80 p-5 shadow-sm">
              <h2 className="mb-4 text-base font-semibold text-slate-900">Connection Info</h2>
              <div className="space-y-3 text-xs">
                <div>
                  <span className="block font-medium uppercase text-slate-400">Google Meet URL</span>
                  {meeting.meetUrl ? (
                    <a
                      href={meeting.meetUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="mt-0.5 block truncate font-medium text-sky-600"
                    >
                      {meeting.meetUrl}
                    </a>
                  ) : (
                    <span className="mt-0.5 block text-slate-400">Not provided</span>
                  )}
                </div>
                <div className="grid grid-cols-2 gap-3 border-t border-slate-100 pt-2">
                  <div>
                    <span className="block font-medium uppercase text-slate-400">Date</span>
                    <span className="mt-0.5 block font-semibold text-slate-800">{formatDate(meeting.scheduledAt)}</span>
                  </div>
                  <div>
                    <span className="block font-medium uppercase text-slate-400">Time</span>
                    <span className="mt-0.5 block font-semibold text-slate-800">{formatTime(meeting.scheduledAt)}</span>
                  </div>
                </div>
                <div className="border-t border-slate-100 pt-2">
                  <span className="block font-medium uppercase text-slate-400">Watched Keywords</span>
                  <span className="mt-0.5 block font-medium text-slate-800">{meeting.keywordAlerts || "Your Name"}</span>
                </div>
              </div>
            </Card>
          </div>
        </div>
      </div>
    </DashboardShell>
  );
}

export default function MeetingDetailPage() {
  return (
    <Suspense
      fallback={
        <DashboardShell>
          <MeetingDetailSkeleton />
        </DashboardShell>
      }
    >
      <MeetingDetailContent />
    </Suspense>
  );
}
