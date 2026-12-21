"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Calendar,
  Video,
  Zap,
  BarChart3,
  FileText,
  RefreshCw,
  Shield,
  Lock,
  Bell,
  Check,
  Plus,
  Minus,
  Play,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { OdallyLogo } from "@/components/brand/OdallyLogo";

/* ---------------------------------------------------------------- helpers */

function Eyebrow({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-2 text-[12px] font-bold uppercase tracking-[0.14em] text-[#159fc5]",
        className
      )}
    >
      <span className="h-1.5 w-1.5 rounded-full bg-[#38c6ec]" />
      {children}
    </span>
  );
}

function SimpleAgentStepper() {
  const [activeStep, setActiveStep] = useState(0);
  const steps = ["Scheduled", "Joining meeting", "Presenting", "Meeting complete"];

  useEffect(() => {
    const timer = setInterval(() => setActiveStep((prev) => (prev + 1) % steps.length), 2400);
    return () => clearInterval(timer);
  }, [steps.length]);

  return (
    <div className="relative w-full rounded-3xl border border-[#ededed] bg-[#f9f9f9] p-8 shadow-[0_24px_60px_-40px_rgba(0,0,0,0.3)] sm:p-10 md:w-1/2">
      <div className="relative flex flex-col space-y-8 before:absolute before:inset-0 before:ml-[11px] before:w-px before:-translate-x-px before:bg-[#ededed]">
        <div
          className="pointer-events-none absolute left-[11px] top-0 w-px -translate-x-px bg-[#38c6ec] transition-all duration-500 ease-out"
          style={{ height: `${(activeStep / (steps.length - 1)) * 100}%` }}
        />
        {steps.map((label, index) => {
          const isActive = index === activeStep;
          const isPassed = index < activeStep;
          const isCompleteStep = index === 3;
          return (
            <div
              key={label}
              className="relative flex cursor-pointer select-none items-center gap-6"
              onClick={() => setActiveStep(index)}
            >
              <div
                className={cn(
                  "z-10 flex h-[22px] w-[22px] shrink-0 items-center justify-center rounded-full bg-white transition-all duration-300",
                  isActive
                    ? isCompleteStep
                      ? "border-2 border-[#10b981]"
                      : "border-2 border-[#38c6ec]"
                    : isPassed
                    ? "border-2 border-[#38c6ec]"
                    : "border-2 border-[#ededed]"
                )}
              >
                {isActive ? (
                  <div
                    className={cn(
                      "h-2.5 w-2.5 rounded-full transition-all duration-300",
                      isCompleteStep ? "bg-[#10b981]" : "bg-[#38c6ec]"
                    )}
                  />
                ) : isPassed ? (
                  <div className="h-2 w-2 rounded-full bg-[#38c6ec]" />
                ) : (
                  <div className="h-2 w-2 rounded-full bg-[#b8b8b8]" />
                )}
              </div>
              <span
                className={cn(
                  "text-[15px] tracking-[-0.0287em] transition-colors duration-300",
                  isActive
                    ? isCompleteStep
                      ? "font-semibold text-[#10b981]"
                      : "font-semibold text-[#000000]"
                    : isPassed
                    ? "font-medium text-[#4a4a4a]"
                    : "font-medium text-[#b8b8b8]"
                )}
              >
                {label}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

/* ---------------------------------------------------------------- FAQ */

const FAQ_ITEMS = [
  {
    q: "What exactly does the agent do in a meeting?",
    a: "At the scheduled time your agent joins the Google Meet link, waits for its turn, shares its screen, and plays the video or presentation you selected. You get an activity log and an optional AI summary afterward.",
  },
  {
    q: "Which meeting platforms are supported?",
    a: "Odally currently joins and presents in Google Meet. Support for additional platforms is on the roadmap.",
  },
  {
    q: "How does credit-based pricing work?",
    a: "1 credit equals 1 minute of live meeting attendance, and each AI executive summary with follow-up draft costs 5 credits. You start with 60 free credits, top up whenever you like, and credits never expire.",
  },
  {
    q: "Is my data secure?",
    a: "Session data is encrypted in transit and at rest, videos live in private object storage behind signed URLs, and every meeting runs in an isolated browser session. Nothing is shared between runs.",
  },
  {
    q: "Do I need a credit card to start?",
    a: "No. Create an account and your 60 free credits are added automatically — enough to test live attendance, presentations, and recaps before you ever pay.",
  },
  {
    q: "Can I cancel or stop a scheduled meeting?",
    a: "Yes. You stay in control from the dashboard — reschedule, edit, or cancel any upcoming meeting at any time before the agent joins.",
  },
];

function FAQ() {
  const [open, setOpen] = useState<number | null>(0);
  return (
    <div className="divide-y divide-[#ededed] border-y border-[#ededed]">
      {FAQ_ITEMS.map((item, i) => {
        const isOpen = open === i;
        return (
          <div key={item.q}>
            <button
              type="button"
              onClick={() => setOpen(isOpen ? null : i)}
              className="flex w-full items-center justify-between gap-6 py-6 text-left"
              aria-expanded={isOpen}
            >
              <span className="text-[17px] font-semibold tracking-[-0.025em] text-[#000000]">{item.q}</span>
              <span
                className={cn(
                  "flex h-8 w-8 shrink-0 items-center justify-center rounded-full border transition-colors",
                  isOpen ? "border-[#38c6ec] bg-[#38c6ec] text-white" : "border-[#ededed] text-[#777777]"
                )}
              >
                {isOpen ? <Minus className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
              </span>
            </button>
            <div
              className={cn(
                "grid transition-all duration-300 ease-out",
                isOpen ? "grid-rows-[1fr] pb-7 opacity-100" : "grid-rows-[0fr] opacity-0"
              )}
            >
              <div className="overflow-hidden">
                <p className="max-w-[560px] text-[15.5px] leading-[1.6] tracking-[-0.02em] text-[#5a5a5a]">{item.a}</p>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}

/* ---------------------------------------------------------------- data */

const METRICS = [
  { num: 100, suffix: "%", label: "Attendance, automated" },
  { num: 60, suffix: "", label: "Free credits on signup" },
  { num: 3, suffix: " steps", label: "From schedule to done" },
  { num: 24, suffix: "/7", label: "Agent availability" },
];

const TESTIMONIALS = [
  {
    quote:
      "Odally handles our recurring product demos end to end. The team gets hours back every week and prospects still see a polished, consistent walkthrough every single time.",
    name: "Sales Lead",
    role: "B2B SaaS",
    initials: "SL",
    featured: true,
  },
  {
    quote: "Setup took minutes. I schedule the call, pick the deck, and the agent shows up and presents.",
    name: "Founder",
    role: "Early-stage startup",
    initials: "FO",
  },
  {
    quote: "We run the same onboarding dozens of times. Now it runs itself — and the log shows how each went.",
    name: "Customer Success",
    role: "Growth-stage team",
    initials: "CS",
  },
];

const PLANS = [
  {
    name: "Free Starter",
    price: "$0",
    credits: "60 credits on signup",
    blurb: "No card required. Test everything immediately.",
    features: ["60 live meeting minutes", "Video & document presenting", "Activity log"],
    cta: { label: "Start free", href: "/dashboard" },
    highlight: false,
    muted: true,
  },
  {
    name: "Starter Pack",
    price: "$9",
    credits: "200 credits",
    blurb: "Up to 200 live meeting minutes.",
    features: ["200 live meeting minutes", "All presentation types", "Email reminders"],
    cta: { label: "Get Starter", href: "/dashboard/billing" },
    highlight: false,
  },
  {
    name: "Pro Pack",
    price: "$24",
    credits: "650 credits",
    blurb: "Built for frequent demos & client calls.",
    features: ["650 live meeting minutes", "AI summaries & recaps", "Keyword alerts", "Priority execution"],
    cta: { label: "Buy Pro Pack", href: "/dashboard/billing" },
    highlight: true,
  },
  {
    name: "Scale Pack",
    price: "$59",
    credits: "2,000 credits",
    blurb: "Highest volume at $0.0295/credit.",
    features: ["2,000 live meeting minutes", "Everything in Pro", "Best per-credit rate"],
    cta: { label: "Get Scale", href: "/dashboard/billing" },
    highlight: false,
  },
];

const USE_CASES = [
  { n: "01", t: "Product demos", d: "Let your agent walk through a product while you focus elsewhere.", icon: Play },
  { n: "02", t: "Sales calls", d: "Present the same material consistently to every prospect.", icon: Video },
  { n: "03", t: "Client presentations", d: "Show up professionally without blocking your calendar.", icon: Calendar },
  { n: "04", t: "Training", d: "Deliver repeatable educational sessions automatically.", icon: FileText },
];

const SECURITY = [
  { icon: Lock, title: "Encrypted credentials", desc: "Session data is encrypted at rest and in transit — your tokens stay yours." },
  { icon: Shield, title: "Private video storage", desc: "Videos live in private object storage behind signed URLs, never public." },
  { icon: RefreshCw, title: "Isolated sessions", desc: "Each meeting runs in its own browser environment with zero shared state." },
  { icon: Bell, title: "Full audit trail", desc: "Every action is timestamped and logged so you always know what happened." },
];

/* ---------------------------------------------------------------- page */

export function LandingSections() {
  return (
    <div className="bg-[#ffffff] font-sans text-[#000000]">
      {/* TRUST STRIP — marquee */}
      <section className="overflow-hidden border-y border-[#ededed] py-16">
        <p className="mb-10 px-6 text-center text-[13px] font-semibold uppercase tracking-[0.14em] text-[#b8b8b8]">
          Built for meetings that shouldn&apos;t require you to be there
        </p>
        <div className="relative">
          <div className="pointer-events-none absolute inset-y-0 left-0 z-10 w-24 bg-gradient-to-r from-white to-transparent" />
          <div className="pointer-events-none absolute inset-y-0 right-0 z-10 w-24 bg-gradient-to-l from-white to-transparent" />
          <div data-marquee className="flex w-max items-center text-[20px] font-semibold uppercase tracking-[0.04em] text-[#9a9a9a]">
            {[0, 1].map((copy) => (
              <div key={copy} className="flex items-center" aria-hidden={copy === 1}>
                {["Sales", "Product demos", "Interviews", "Client calls", "Internal meetings", "Presentations", "Training", "Onboarding"].map(
                  (word) => (
                    <span key={word} className="flex items-center">
                      <span className="px-8">{word}</span>
                      <span className="h-1.5 w-1.5 rounded-full bg-[#38c6ec]" />
                    </span>
                  )
                )}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* METRICS */}
      <section className="py-20">
        <div className="mx-auto max-w-[1100px] px-6">
          <div data-reveal className="grid grid-cols-2 gap-px overflow-hidden rounded-3xl border border-[#ededed] bg-[#ededed] md:grid-cols-4">
            {METRICS.map((m) => (
              <div key={m.label} className="bg-white px-6 py-12 text-center">
                <div className="text-[44px] font-[560] tracking-[-0.05em] text-black">
                  <span data-countup={m.num}>{m.num}</span>
                  <span className="text-[#38c6ec]">{m.suffix}</span>
                </div>
                <div className="mt-2 text-[13.5px] tracking-[-0.02em] text-[#777777]">{m.label}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* PROBLEM — split-screen before / after */}
      <section className="py-24">
        <div className="mx-auto max-w-[1100px] px-6">
          <div className="mx-auto mb-16 max-w-2xl text-center">
            <Eyebrow className="mb-5">The problem</Eyebrow>
            <h2 className="mb-5 text-[40px] font-[480] leading-[1.05] tracking-[-0.055em] md:text-[54px]">
              Not every meeting needs you.
            </h2>
            <p className="text-[17px] leading-[1.5] tracking-[-0.03em] text-[#5a5a5a] md:text-[19px]">
              Some meetings need your presence. Others just need someone to show up, present the right
              information, and keep things moving.
            </p>
          </div>

          <div className="relative mx-auto grid max-w-[900px] overflow-hidden rounded-[28px] border border-[#ededed] shadow-[0_30px_80px_-50px_rgba(0,0,0,0.3)] md:grid-cols-2">
            {/* vs badge */}
            <div className="pointer-events-none absolute left-1/2 top-1/2 z-10 hidden -translate-x-1/2 -translate-y-1/2 md:block">
              <div className="flex h-12 w-12 items-center justify-center rounded-full border border-[#ededed] bg-white text-[12px] font-bold uppercase tracking-wider text-[#9a9a9a] shadow-sm">
                vs
              </div>
            </div>

            <div className="bg-[#f9f9f9] p-9 sm:p-11">
              <h3 className="mb-6 text-[13px] font-bold uppercase tracking-[0.1em] text-[#9a9a9a]">The manual way</h3>
              <ul className="space-y-4 text-[15.5px] font-medium tracking-[-0.0287em] text-[#9a9a9a]">
                {["Block your calendar", "Join the call", "Wait for your turn", "Share your screen", "Present the same material again", "Stay until it ends"].map(
                  (t) => (
                    <li key={t} className="flex items-center gap-3">
                      <span className="flex h-5 w-5 items-center justify-center rounded-full border border-[#dcdcdc]">
                        <span className="h-1.5 w-1.5 rounded-full bg-[#cfcfcf]" />
                      </span>
                      {t}
                    </li>
                  )
                )}
              </ul>
            </div>

            <div className="relative bg-white p-9 sm:p-11">
              <div className="absolute inset-x-0 top-0 h-1 bg-[#38c6ec]" />
              <h3 className="mb-6 flex items-center gap-2 text-[13px] font-bold uppercase tracking-[0.1em] text-[#159fc5]">
                With Odally
              </h3>
              <ul className="space-y-4 text-[15.5px] font-semibold tracking-[-0.0287em] text-black">
                {["Schedule it once", "Choose the presentation", "The agent joins for you", "It presents on cue", "You get a summary", "Get your time back"].map(
                  (t) => (
                    <li key={t} className="flex items-center gap-3">
                      <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[#38c6ec]">
                        <Check className="h-3 w-3 text-white" strokeWidth={3} />
                      </span>
                      {t}
                    </li>
                  )
                )}
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* HOW IT WORKS */}
      <section id="how-it-works" className="bg-[#f2f2f2] py-24 md:py-32">
        <div className="mx-auto max-w-[1100px] px-6">
          <div className="mb-16 text-center">
            <Eyebrow className="mb-5">How it works</Eyebrow>
            <h2 className="text-[34px] font-[480] leading-[1.05] tracking-[-0.055em] md:text-[46px]">
              Three steps. Then you&apos;re done.
            </h2>
          </div>
          <div data-reveal className="relative grid gap-8 md:grid-cols-3">
            {/* connector */}
            <div className="pointer-events-none absolute left-0 right-0 top-[18px] hidden h-px bg-gradient-to-r from-transparent via-[#d8d8d8] to-transparent md:block" />

            <StepCard n="01" accent label="Schedule" desc="Choose the date, time, and meeting link.">
              <div className="flex aspect-[4/5] items-center justify-center overflow-hidden rounded-2xl border border-[#ededed] bg-white p-2 shadow-sm">
                <img src="/images/steps/step1-schedule.jpg" alt="Scheduling a meeting in Odally" className="h-full w-full rounded-xl object-contain" />
              </div>
            </StepCard>

            <StepCard n="02" label="Prepare" desc="Select the video or presentation your agent should use.">
              <div className="flex aspect-[4/5] flex-col justify-between rounded-2xl border border-[#ededed] bg-white p-6 shadow-sm">
                <div className="space-y-4">
                  <div className="text-base font-bold text-[#0f172a]">Select presentation</div>
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between rounded-xl border-2 border-[#38c6ec] bg-[#f4fbfd] p-3">
                      <div className="flex items-center gap-3">
                        <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#e0f2fe] text-xs font-bold text-[#087c9f]">MP4</div>
                        <div>
                          <p className="text-xs font-bold text-[#0f172a]">Product Demo.mp4</p>
                          <p className="text-[11px] text-[#777777]">12 mins • 1080p</p>
                        </div>
                      </div>
                      <div className="flex h-5 w-5 items-center justify-center rounded-full bg-[#38c6ec] text-xs text-white">✓</div>
                    </div>
                    <div className="flex items-center justify-between rounded-xl border border-[#ededed] p-3">
                      <div className="flex items-center gap-3">
                        <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#f2f2f2] text-xs font-bold text-[#777777]">MP4</div>
                        <div>
                          <p className="text-xs font-medium text-[#333333]">Client Walkthrough.mp4</p>
                          <p className="text-[11px] text-[#b8b8b8]">24 mins • 1080p</p>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
                <div className="flex justify-end border-t border-[#f2f2f2] pt-4">
                  <div className="rounded-lg bg-black px-5 py-2 text-xs font-medium text-white">Next</div>
                </div>
              </div>
            </StepCard>

            <StepCard n="03" label="Let it run" desc="Your agent joins at the scheduled time and presents.">
              <div className="flex aspect-[4/5] flex-col justify-between rounded-2xl border border-[#ededed] bg-white p-6 shadow-sm">
                <div className="space-y-3.5">
                  <div className="rounded-xl border border-[#f2f2f2] bg-[#f9f9f9] p-3.5">
                    <p className="mb-1.5 text-xs font-bold text-[#0f172a]">Execution log</p>
                    <div className="flex items-center gap-2">
                      <span className="h-2 w-2 rounded-full bg-[#38c6ec]" />
                      <span className="text-xs font-semibold text-[#333333]">Completed</span>
                    </div>
                    <p className="mt-1 pl-4 text-[11px] text-[#b8b8b8]">October 12, 2026 · 2:02 PM</p>
                  </div>
                  <div className="space-y-2.5 rounded-xl border border-[#f2f2f2] p-3.5">
                    <div className="flex items-center justify-between">
                      <p className="text-xs font-bold text-[#0f172a]">Execution</p>
                      <span className="flex items-center gap-1 text-[11px] font-medium text-emerald-600">
                        <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" /> Completed successfully
                      </span>
                    </div>
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#f2f2f2]">
                      <div className="h-full w-full rounded-full bg-[#38c6ec]" />
                    </div>
                  </div>
                </div>
                <div className="flex flex-col gap-2 pt-2">
                  <div className="w-full rounded-lg border border-[#ededed] py-2 text-center text-xs font-medium text-[#333333]">All meetings</div>
                  <div className="w-full rounded-lg bg-black py-2 text-center text-xs font-medium text-white">Open Google Meet</div>
                </div>
              </div>
            </StepCard>
          </div>
        </div>
      </section>

      {/* FEATURES — bento grid */}
      <section id="features" className="py-24 md:py-32">
        <div className="mx-auto max-w-[1100px] px-6">
          <div className="mx-auto mb-14 max-w-2xl text-center">
            <Eyebrow className="mb-5">Platform</Eyebrow>
            <h2 className="mb-5 text-[34px] font-[480] leading-[1.05] tracking-[-0.055em] md:text-[46px]">
              Everything your agent needs to show up.
            </h2>
            <p className="text-[17px] leading-[1.5] tracking-[-0.03em] text-[#5a5a5a]">
              A complete toolkit for scheduling, presenting, and reporting on meetings — without you in the room.
            </p>
          </div>

          <div data-reveal className="grid auto-rows-[minmax(0,1fr)] grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-6">
            {/* Big hero tile */}
            <div className="relative flex flex-col justify-between overflow-hidden rounded-3xl border border-[#ededed] bg-[#f9f9f9] p-8 sm:col-span-2 lg:col-span-4 lg:row-span-2">
              <div>
                <div className="mb-5 flex h-12 w-12 items-center justify-center rounded-2xl bg-[#38c6ec] text-white">
                  <Zap className="h-6 w-6" strokeWidth={1.9} />
                </div>
                <h3 className="text-[22px] font-semibold tracking-[-0.03em] text-black">Automated joining & presenting</h3>
                <p className="mt-2 max-w-md text-[15px] leading-[1.55] tracking-[-0.02em] text-[#6a6a6a]">
                  Your agent launches, joins Google Meet, shares its screen, and plays your material — the moment the meeting starts.
                </p>
              </div>
              {/* mock */}
              <div className="mt-8 flex items-center gap-4 rounded-2xl border border-[#ededed] bg-white p-4 shadow-sm">
                <span className="relative flex h-12 w-12 items-center justify-center rounded-full bg-[#f4fbfd]">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#38c6ec] opacity-30" />
                  <Play className="relative h-5 w-5 text-[#159fc5]" fill="currentColor" strokeWidth={0} />
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between">
                    <p className="text-[13px] font-semibold text-black">Presenting · Product Demo.mp4</p>
                    <span className="text-[11px] font-medium text-[#159fc5]">Live</span>
                  </div>
                  <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-[#eef2f4]">
                    <div className="h-full w-2/3 rounded-full bg-[#38c6ec]" />
                  </div>
                </div>
              </div>
            </div>

            <BentoTile tilt icon={Calendar} title="Smart scheduling" desc="Timezone-aware scheduling with reminders for every upcoming meeting." className="lg:col-span-2" />
            <BentoTile tilt icon={Video} title="Presentation library" desc="Upload and manage videos, docs, and talking points your agent can present." className="lg:col-span-2" />
            <BentoTile tilt icon={FileText} title="AI summaries" desc="An executive summary and follow-up draft after every meeting." className="lg:col-span-3 sm:col-span-1" />
            <BentoTile tilt icon={RefreshCw} title="Auto recovery" desc="Retries recover from browser crashes, network drops, and errors." className="lg:col-span-3 sm:col-span-1" />

            {/* Wide dark monitoring banner */}
            <div className="relative overflow-hidden rounded-3xl border border-[#1f1f1f] bg-[#0b0b0b] p-8 text-white sm:col-span-2 lg:col-span-6">
              <div className="flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
                <div>
                  <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-2xl bg-[#111] text-[#38c6ec] ring-1 ring-white/10">
                    <BarChart3 className="h-[22px] w-[22px]" strokeWidth={1.9} />
                  </div>
                  <h3 className="text-[20px] font-semibold tracking-[-0.03em]">Live monitoring, every step</h3>
                  <p className="mt-2 max-w-sm text-[14.5px] leading-[1.5] text-[#9a9a9a]">
                    Watch state transitions in real time with a timestamped activity log for every run.
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2.5">
                  {["Scheduled", "Joining", "Presenting", "Complete"].map((s, i) => (
                    <span
                      key={s}
                      className={cn(
                        "inline-flex items-center gap-2 rounded-full px-3.5 py-2 text-[12.5px] font-medium",
                        i === 2 ? "bg-[#38c6ec] text-black" : "bg-white/5 text-[#c9c9c9] ring-1 ring-white/10"
                      )}
                    >
                      <span className={cn("h-1.5 w-1.5 rounded-full", i < 3 ? "bg-[#38c6ec]" : "bg-[#5a5a5a]")} />
                      {s}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* AGENT TIMELINE */}
      <section className="bg-[#f9f9f9] py-24 md:py-32">
        <div className="mx-auto flex max-w-[1100px] flex-col items-center gap-12 px-6 md:flex-row md:gap-20">
          <div className="w-full md:w-1/2">
            <Eyebrow className="mb-5">In the meeting</Eyebrow>
            <h2 className="mb-6 text-[34px] font-[480] leading-[1.05] tracking-[-0.055em] sm:text-[40px] md:text-[46px]">
              When it&apos;s time, your agent shows up.
            </h2>
            <p className="mb-8 text-[16.5px] leading-[1.5] tracking-[-0.03em] text-[#5a5a5a]">
              At the scheduled time, your agent joins the meeting, gets ready, and presents the material you&apos;ve
              selected — while you track every step live.
            </p>
            <Link
              href="/dashboard"
              className="group inline-flex items-center gap-2 text-[15px] font-semibold tracking-[-0.02em] text-black transition-colors hover:text-[#159fc5]"
            >
              Schedule your first meeting
              <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
            </Link>
          </div>
          <SimpleAgentStepper />
        </div>
      </section>

      {/* SECURITY — split screen */}
      <section className="py-24 md:py-32">
        <div className="mx-auto grid max-w-[1100px] items-center gap-16 px-6 lg:grid-cols-2">
          <div>
            <Eyebrow className="mb-5">Security &amp; trust</Eyebrow>
            <h2 className="mb-5 text-[34px] font-[480] leading-[1.05] tracking-[-0.055em] md:text-[46px]">
              Built for automation you can trust.
            </h2>
            <p className="mb-10 text-[17px] leading-[1.5] tracking-[-0.03em] text-[#5a5a5a]">
              Your security and privacy are the foundation of the product — not an afterthought.
            </p>
            <div className="space-y-6">
              {SECURITY.map((s) => (
                <div key={s.title} className="flex gap-4">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#f4fbfd] text-[#159fc5]">
                    <s.icon className="h-5 w-5" strokeWidth={1.9} />
                  </div>
                  <div>
                    <h3 className="text-[15.5px] font-semibold tracking-[-0.02em] text-black">{s.title}</h3>
                    <p className="mt-0.5 text-[14.5px] leading-[1.5] text-[#777777]">{s.desc}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div data-tilt-in className="overflow-hidden rounded-3xl border border-[#1f1f1f] bg-[#0b0b0b] shadow-[0_40px_90px_-40px_rgba(0,0,0,0.6)]">
            <div className="flex items-center gap-2 border-b border-[#1a1a1a] px-6 py-4">
              <span className="h-3 w-3 rounded-full bg-[#2e2e2e]" />
              <span className="h-3 w-3 rounded-full bg-[#2e2e2e]" />
              <span className="h-3 w-3 rounded-full bg-[#2e2e2e]" />
              <span className="ml-3 text-[12px] font-medium text-[#6b6b6b]">security · status</span>
              <span className="ml-auto flex items-center gap-1.5 text-[11.5px] font-medium text-[#38c6ec]">
                <span className="h-1.5 w-1.5 rounded-full bg-[#38c6ec]" /> All systems normal
              </span>
            </div>
            <div className="px-6 py-2">
              {[
                { label: "CREDENTIALS", text: "Encrypted at rest + in transit" },
                { label: "STORAGE", text: "Private + signed URLs" },
                { label: "SESSIONS", text: "Fully isolated" },
                { label: "AUDIT", text: "100% logged" },
                { label: "RECOVERY", text: "Automatic retries" },
              ].map((row) => (
                <div key={row.label} className="flex items-center justify-between border-b border-[#161616] py-4 last:border-0">
                  <span className="font-mono text-[11px] font-bold tracking-[0.1em] text-[#6b6b6b]">{row.label}</span>
                  <span className="flex items-center gap-2 text-[14px] font-medium text-[#eaeaea]">
                    <Check className="h-4 w-4 text-[#38c6ec]" strokeWidth={2.5} />
                    {row.text}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* PRESENTATION LIBRARY */}
      <section className="bg-[#000000] py-24 text-white md:py-32">
        <div className="mx-auto mb-16 max-w-[1100px] px-6 text-center">
          <h2 className="mb-6 text-[40px] font-[480] leading-[1.05] tracking-[-0.055em] md:text-[50px]">
            Give it something to present.
          </h2>
          <p className="mx-auto max-w-2xl text-[16.5px] leading-[1.5] tracking-[-0.03em] text-[#9a9a9a]">
            Upload a presentation, product demo, walkthrough, training video, or anything else your meeting requires.
          </p>
        </div>
        <div className="mx-auto max-w-[800px] overflow-hidden rounded-3xl border border-[#2e2e2e] bg-[#0d0d0d] px-6 shadow-[0_40px_90px_-50px_rgba(56,198,236,0.3)]">
          <div className="flex items-center justify-between border-b border-[#2e2e2e] py-4">
            <span className="text-[14.3px] font-medium tracking-[-0.0447em] text-white">Presentation library</span>
            <span className="rounded-full bg-white/5 px-3 py-1 text-[12px] text-[#9a9a9a] ring-1 ring-white/10">4 files</span>
          </div>
          <div data-reveal className="divide-y divide-[#1c1c1c]">
            {[
              { f: "Product Demo.mp4", d: "12 mins" },
              { f: "Client Walkthrough.mp4", d: "24 mins" },
              { f: "Q3 Product Update.mp4", d: "18 mins" },
              { f: "Onboarding Presentation.mp4", d: "31 mins" },
            ].map((item) => (
              <div key={item.f} className="group flex cursor-pointer items-center justify-between py-4 transition-colors hover:bg-white/[0.03]">
                <div className="flex items-center gap-4">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/5 ring-1 ring-white/10 transition-colors group-hover:bg-[#38c6ec] group-hover:ring-[#38c6ec]">
                    <Play className="h-4 w-4 text-white" fill="currentColor" strokeWidth={0} />
                  </div>
                  <span className="text-[15px] font-medium text-white">{item.f}</span>
                </div>
                <span className="text-[13.5px] text-[#8a8a8a]">{item.d}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* USE CASES */}
      <section className="bg-[#f9f9f9] py-24 md:py-32">
        <div className="mx-auto max-w-[1100px] px-6">
          <Eyebrow className="mb-5">Use cases</Eyebrow>
          <h2 className="mb-14 max-w-2xl text-[40px] font-[480] leading-[1.05] tracking-[-0.055em] md:text-[52px]">
            Built for meetings you don&apos;t need to sit through.
          </h2>

          <div data-reveal className="grid gap-5 sm:grid-cols-2">
            {USE_CASES.map((u) => (
              <div
                key={u.t}
                className="group rounded-3xl border border-[#ededed] bg-white p-8 transition-all duration-200 hover:-translate-y-1 hover:shadow-[0_24px_50px_-30px_rgba(0,0,0,0.25)]"
              >
                <div className="mb-6 flex items-start justify-between">
                  <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#f4fbfd] text-[#159fc5] transition-colors group-hover:bg-[#38c6ec] group-hover:text-white">
                    <u.icon className="h-6 w-6" strokeWidth={1.8} />
                  </div>
                  <span className="text-[14px] font-semibold text-[#cfcfcf]">{u.n}</span>
                </div>
                <h3 className="text-[21px] font-semibold tracking-[-0.025em]">{u.t}</h3>
                <p className="mt-2 text-[15.5px] leading-[1.5] tracking-[-0.02em] text-[#6a6a6a]">{u.d}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* TESTIMONIALS — editorial */}
      <section className="py-24 md:py-32">
        <div className="mx-auto max-w-[1100px] px-6">
          <div className="mb-14 text-center">
            <Eyebrow className="mb-5">Why teams use Odally</Eyebrow>
            <h2 className="text-[34px] font-[480] leading-[1.05] tracking-[-0.055em] md:text-[46px]">
              Time back, every single week.
            </h2>
          </div>
          <div data-reveal className="grid gap-5 lg:grid-cols-3 lg:grid-rows-2">
            {TESTIMONIALS.map((t) => (
              <figure
                key={t.name}
                className={cn(
                  "flex flex-col rounded-3xl border p-8",
                  t.featured
                    ? "border-[#38c6ec] bg-[#f4fbfd] lg:col-span-2 lg:row-span-2"
                    : "border-[#ededed] bg-white"
                )}
              >
                <div className="mb-5 flex gap-1 text-[#38c6ec]" aria-hidden="true">
                  {Array.from({ length: 5 }).map((_, i) => (
                    <Star key={i} />
                  ))}
                </div>
                <blockquote
                  className={cn(
                    "flex-1 tracking-[-0.025em] text-[#2e2e2e]",
                    t.featured ? "text-[22px] font-[460] leading-[1.4] md:text-[26px]" : "text-[15.5px] leading-[1.6]"
                  )}
                >
                  “{t.quote}”
                </blockquote>
                <figcaption className="mt-7 flex items-center gap-3 border-t border-black/[0.06] pt-6">
                  <span className="flex h-10 w-10 items-center justify-center rounded-full bg-[#38c6ec] text-[13px] font-bold text-white">
                    {t.initials}
                  </span>
                  <span>
                    <span className="block text-[14.5px] font-semibold tracking-[-0.02em] text-black">{t.name}</span>
                    <span className="block text-[13px] text-[#9a9a9a]">{t.role}</span>
                  </span>
                </figcaption>
              </figure>
            ))}
          </div>
        </div>
      </section>

      {/* PRICING */}
      <section id="pricing" className="border-t border-[#ededed] bg-[#ffffff] py-24 md:py-32">
        <div className="mx-auto max-w-[1100px] px-6">
          <div className="mx-auto mb-16 max-w-2xl text-center">
            <Eyebrow className="mb-5">Simple credit pricing</Eyebrow>
            <h2 className="mb-5 text-[36px] font-[480] leading-[1.05] tracking-[-0.05em] md:text-[48px]">
              Start free. Pay only for what you use.
            </h2>
            <p className="text-[16px] leading-[1.5] tracking-[-0.03em] text-[#5a5a5a]">
              1 credit = 1 minute of live meeting attendance &nbsp;·&nbsp; 5 credits per AI executive summary &amp;
              follow-up draft. Credits never expire.
            </p>
          </div>

          <div data-reveal className="grid items-stretch gap-5 md:grid-cols-2 lg:grid-cols-4">
            {PLANS.map((plan) => (
              <div
                key={plan.name}
                {...(plan.highlight ? { "data-tilt": "" } : {})}
                className={cn(
                  "relative flex flex-col rounded-3xl p-7",
                  plan.highlight
                    ? "border-2 border-[#38c6ec] bg-white shadow-[0_24px_50px_-24px_rgba(21,159,197,0.35)]"
                    : plan.muted
                    ? "border border-[#ededed] bg-[#f9f9f9]"
                    : "border border-[#ededed] bg-white"
                )}
              >
                {plan.highlight && (
                  <span className="absolute -top-3 left-1/2 -translate-x-1/2 rounded-full bg-[#38c6ec] px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-white">
                    Popular
                  </span>
                )}
                <div className="text-[12px] font-bold uppercase tracking-wider text-[#777777]">{plan.name}</div>
                <div className="mt-3 flex items-end gap-1">
                  <span className="text-[38px] font-bold leading-none tracking-[-0.04em]">{plan.price}</span>
                </div>
                <div className="mt-1 text-[13px] font-semibold text-[#159fc5]">{plan.credits}</div>
                <p className="mt-3 text-[13.5px] leading-relaxed text-[#6a6a6a]">{plan.blurb}</p>

                <ul className="mt-6 space-y-2.5 border-t border-[#ededed] pt-6">
                  {plan.features.map((f) => (
                    <li key={f} className="flex items-start gap-2.5 text-[13px] text-[#444444]">
                      <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#38c6ec]" strokeWidth={3} />
                      {f}
                    </li>
                  ))}
                </ul>

                <Link
                  href={plan.cta.href}
                  className={cn(
                    "mt-7 flex h-11 w-full items-center justify-center rounded-xl text-[13.5px] font-semibold transition-all",
                    plan.highlight
                      ? "bg-[#000000] text-white hover:opacity-90"
                      : "border border-[#dcdcdc] bg-white hover:bg-[#f2f2f2]"
                  )}
                >
                  {plan.cta.label}
                </Link>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* FAQ — split layout */}
      <section id="faq" className="bg-[#f9f9f9] py-24 md:py-32">
        <div className="mx-auto grid max-w-[1100px] gap-12 px-6 lg:grid-cols-[0.8fr_1.2fr]">
          <div className="lg:sticky lg:top-28 lg:self-start">
            <Eyebrow className="mb-5">FAQ</Eyebrow>
            <h2 className="text-[34px] font-[480] leading-[1.05] tracking-[-0.055em] md:text-[42px]">
              Questions, answered.
            </h2>
            <p className="mt-5 max-w-xs text-[15.5px] leading-[1.5] tracking-[-0.02em] text-[#6a6a6a]">
              Everything you need to know about how the agent shows up and presents for you.
            </p>
            <Link
              href="/dashboard"
              className="group mt-7 inline-flex items-center gap-2 text-[15px] font-semibold tracking-[-0.02em] text-black transition-colors hover:text-[#159fc5]"
            >
              Still curious? Try it free
              <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
            </Link>
          </div>
          <FAQ />
        </div>
      </section>

      {/* FINAL CTA */}
      <section className="relative overflow-hidden bg-[#38c6ec] py-24 text-center text-[#000000] md:py-40">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-[0.07]"
          style={{
            backgroundImage: "linear-gradient(#000 1px, transparent 1px), linear-gradient(90deg, #000 1px, transparent 1px)",
            backgroundSize: "44px 44px",
          }}
        />
        <div className="relative mx-auto max-w-[820px] px-6">
          <h2 className="mb-8 text-3xl font-[480] leading-[1.05] tracking-[-0.055em] sm:text-4xl md:text-[56px]">
            Your calendar is already full.
            <br className="hidden sm:inline" />
            Your agent doesn&apos;t need a break.
          </h2>
          <p className="mb-12 text-lg font-medium tracking-[-0.0475em] text-black/80 md:text-[20px]">
            Schedule your next meeting and let your agent handle the presentation.
          </p>
          <div className="flex flex-col items-center justify-center gap-4 sm:flex-row">
            <Link
              href="/dashboard"
              className="flex h-14 w-full items-center justify-center rounded-full bg-[#000000] px-8 text-[16px] font-bold tracking-[-0.02em] text-white transition-transform hover:-translate-y-0.5 sm:w-auto"
            >
              Get started free
            </Link>
            <Link
              href="#how-it-works"
              className="flex h-14 w-full items-center justify-center rounded-full border-2 border-[#000000] bg-transparent px-8 text-[16px] font-bold tracking-[-0.02em] text-[#000000] transition-all hover:bg-[#000000] hover:text-white sm:w-auto"
            >
              See how it works
            </Link>
          </div>
        </div>
      </section>

      {/* FOOTER */}
      <footer className="bg-[#ffffff] py-16">
        <div className="mx-auto max-w-[1100px] px-6">
          <div className="mb-16 flex flex-col justify-between gap-12 md:flex-row">
            <div className="max-w-[300px]">
              <div className="mb-6 flex items-center">
                <OdallyLogo color="#000000" className="h-7 w-auto" />
              </div>
              <p className="text-[14.5px] leading-[1.5] tracking-[-0.0447em] text-[#9a9a9a]">
                An AI meeting agent that shows up and presents for you — so your calendar stays yours.
              </p>
            </div>

            <div className="flex flex-wrap gap-12 text-[15px] font-medium tracking-[-0.0287em] sm:gap-16">
              <div className="flex flex-col gap-4">
                <span className="font-semibold text-[#000000]">Product</span>
                <Link href="#how-it-works" className="text-[#9a9a9a] transition-colors hover:text-[#000000]">How it works</Link>
                <Link href="#features" className="text-[#9a9a9a] transition-colors hover:text-[#000000]">Features</Link>
                <Link href="#pricing" className="text-[#9a9a9a] transition-colors hover:text-[#000000]">Pricing</Link>
              </div>
              <div className="flex flex-col gap-4">
                <span className="font-semibold text-[#000000]">Resources</span>
                <Link href="#faq" className="text-[#9a9a9a] transition-colors hover:text-[#000000]">FAQ</Link>
                <Link href="/dashboard" className="text-[#9a9a9a] transition-colors hover:text-[#000000]">Dashboard</Link>
                <Link href="/dashboard/billing" className="text-[#9a9a9a] transition-colors hover:text-[#000000]">Billing</Link>
              </div>
              <div className="flex flex-col gap-4">
                <span className="font-semibold text-[#000000]">Company</span>
                <Link href="/policy" className="text-[#9a9a9a] transition-colors hover:text-[#000000]">Privacy Policy</Link>
                <Link href="/terms" className="text-[#9a9a9a] transition-colors hover:text-[#000000]">Terms of Service</Link>
              </div>
            </div>
          </div>

          <div className="flex flex-col items-start justify-between gap-4 border-t border-[#ededed] pt-8 text-[14px] text-[#9a9a9a] sm:flex-row sm:items-center">
            <span>© 2026 Odally. All rights reserved.</span>
            <span className="inline-flex items-center gap-2">
              <span className="h-1.5 w-1.5 rounded-full bg-[#38c6ec]" />
              Meetings that run themselves
            </span>
          </div>
        </div>
      </footer>
    </div>
  );
}

/* ---------------------------------------------------------------- small components */

function StepCard({
  n,
  label,
  desc,
  accent,
  children,
}: {
  n: string;
  label: string;
  desc: string;
  accent?: boolean;
  children: React.ReactNode;
}) {
  return (
    <div className="relative flex flex-col">
      <div className="mb-4 flex items-center gap-3">
        <span
          className={cn(
            "flex h-9 w-9 items-center justify-center rounded-full border-2 bg-[#f2f2f2] text-[13px] font-bold",
            accent ? "border-[#38c6ec] text-[#159fc5]" : "border-[#d8d8d8] text-[#777777]"
          )}
        >
          {n}
        </span>
        <span className="text-[16px] font-semibold tracking-[-0.02em] text-black">{label}</span>
      </div>
      <p className="mb-7 text-[15px] leading-[1.5] tracking-[-0.03em] text-[#6a6a6a]">{desc}</p>
      {children}
    </div>
  );
}

function BentoTile({
  icon: Icon,
  title,
  desc,
  className,
  tilt,
}: {
  icon: React.ComponentType<{ className?: string; strokeWidth?: number }>;
  title: string;
  desc: string;
  className?: string;
  tilt?: boolean;
}) {
  return (
    <div
      {...(tilt ? { "data-tilt": "" } : {})}
      className={cn(
        "group flex flex-col rounded-3xl border border-[#ededed] bg-white p-7 transition-[border-color,box-shadow] duration-200 hover:border-[#bcecf7] hover:shadow-[0_18px_40px_-24px_rgba(21,159,197,0.35)]",
        className
      )}
    >
      <div className="mb-5 flex h-11 w-11 items-center justify-center rounded-2xl bg-[#f4fbfd] text-[#159fc5] transition-transform duration-200 group-hover:scale-105">
        <Icon className="h-[22px] w-[22px]" strokeWidth={1.8} />
      </div>
      <h3 className="mb-2 text-[17px] font-semibold tracking-[-0.025em] text-black">{title}</h3>
      <p className="text-[14.5px] leading-[1.5] tracking-[-0.02em] text-[#777777]">{desc}</p>
    </div>
  );
}

function Star() {
  return (
    <svg viewBox="0 0 20 20" className="h-4 w-4" fill="currentColor" aria-hidden="true">
      <path d="M10 1.6l2.47 5.01 5.53.8-4 3.9.94 5.5L10 14.9l-4.95 2.6.94-5.5-4-3.9 5.53-.8z" />
    </svg>
  );
}
