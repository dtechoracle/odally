"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { LandingSections } from "./LandingSections";
import { OdallyLogo } from "@/components/brand/OdallyLogo";
import { ParticleStory } from "@/components/landing/ParticleStory";
import { ScrollReveals } from "@/components/landing/ScrollReveals";
import { SmoothScroll } from "@/components/landing/SmoothScroll";
import { gsap, MOTION_OK, SplitText, useGSAP } from "@/lib/gsap";
import { Check, Mic, MonitorUp, PhoneOff, Play, Sparkles, Video as VideoIcon } from "lucide-react";

const VIDEO_URL =
  "https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20260826_125119_4963ddd4-c287-4044-b014-b68943cdd8bd.mp4";
const POSTER_URL =
  "https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20260826_125039_45a71f04-36dd-4620-99d8-7526316d439e.png";

const NAV_LINKS = [
  { label: "Product", href: "#product" },
  { label: "How it works", href: "#how-it-works" },
  { label: "Pricing", href: "#pricing" },
  { label: "FAQ", href: "#faq" },
];

const pageStyles = `
@import url("https://fonts.googleapis.com/css2?family=Figtree:wght@100..900&display=swap");

.odally-home {
  --c-ink: #000000;
  --c-ink-soft: #2e2e2e;
  --c-muted: #b8b8b8;
  --c-border: #ededed;
  --c-accent: #38c6ec;
  --c-accent-deep: #159fc5;
  font-family: 'Figtree', -apple-system, BlinkMacSystemFont, 'Segoe UI', Helvetica, Arial, sans-serif;
  -webkit-font-smoothing: antialiased;
  -moz-osx-font-smoothing: grayscale;
  text-rendering: geometricPrecision;
  background: #ffffff;
  color: var(--c-ink);
}

@keyframes odally-rise {
  from { opacity: 0; transform: translateY(16px); }
  to { opacity: 1; transform: translateY(0); }
}
@keyframes odally-fade {
  from { opacity: 0; }
  to { opacity: 1; }
}
.odally-anim { opacity: 0; animation: odally-rise 0.7s cubic-bezier(0.16, 1, 0.3, 1) forwards; }
.odally-anim-1 { animation-delay: 0.05s; }
.odally-anim-2 { animation-delay: 0.14s; }
.odally-anim-3 { animation-delay: 0.23s; }
.odally-anim-4 { animation-delay: 0.32s; }
.odally-anim-5 { animation-delay: 0.42s; }
@media (prefers-reduced-motion: reduce) {
  .odally-anim { opacity: 1; animation: none; }
}
`;

export default function HomePage() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const headerRef = useRef<HTMLElement>(null);
  const heroRef = useRef<HTMLElement>(null);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add(MOTION_OK, () => {
        const cleanups: (() => void)[] = [];

        // Headline rises in, word by word, behind a line mask.
        const split = SplitText.create("[data-hero-headline]", { type: "lines,words", mask: "lines" });
        gsap.from(split.words, { yPercent: 120, duration: 1, stagger: 0.07, ease: "power4.out", delay: 0.08 });
        cleanups.push(() => split.revert());

        // The live visual lands, then the status chips pop in.
        gsap.set("[data-hero-visual]", { transformPerspective: 1500, transformOrigin: "50% 50%" });
        gsap.from("[data-hero-visual]", { autoAlpha: 0, y: 56, scale: 0.95, duration: 1.1, ease: "power3.out", delay: 0.35 });
        gsap.from("[data-float]", { autoAlpha: 0, y: 20, scale: 0.8, duration: 0.7, stagger: 0.12, ease: "back.out(1.7)", delay: 0.95 });

        // Chips bob gently on their own.
        gsap.utils.toArray<HTMLElement>("[data-float]").forEach((chip, i) => {
          gsap.to(chip, { y: "+=10", duration: 2.4 + i * 0.35, ease: "sine.inOut", repeat: -1, yoyo: true, delay: 1.1 + i * 0.2 });
        });

        // Multi-layer pointer parallax: chips drift sideways by depth, the frame tilts in 3D.
        const layers = gsap.utils.toArray<HTMLElement>("[data-parallax]").map((element) => ({
          shift: gsap.quickTo(element, "x", { duration: 1, ease: "power3.out" }),
          depth: Number(element.dataset.depth) || 0.4,
        }));
        const rotY = gsap.quickTo("[data-hero-visual]", "rotationY", { duration: 1, ease: "power3.out" });
        const rotX = gsap.quickTo("[data-hero-visual]", "rotationX", { duration: 1, ease: "power3.out" });
        const el = heroRef.current;
        const move = (event: PointerEvent) => {
          if (event.pointerType !== "mouse") return;
          const nx = event.clientX / innerWidth - 0.5;
          const ny = event.clientY / innerHeight - 0.5;
          layers.forEach((layer) => layer.shift(nx * layer.depth * 70));
          rotY(nx * 7);
          rotX(-ny * 6);
        };
        el?.addEventListener("pointermove", move);
        cleanups.push(() => el?.removeEventListener("pointermove", move));

        gsap.to("[data-hero-visual]", {
          yPercent: -8,
          ease: "none",
          scrollTrigger: { trigger: heroRef.current, start: "top top", end: "bottom top", scrub: 0.6 },
        });

        return () => cleanups.forEach((fn) => fn());
      });
    },
    { scope: heroRef },
  );

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (headerRef.current && !headerRef.current.contains(e.target as Node)) setMenuOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMenuOpen(false);
    };
    document.addEventListener("click", onClick);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("click", onClick);
      document.removeEventListener("keydown", onKey);
    };
  }, []);

  return (
    <>
      <style>{pageStyles}</style>
      <SmoothScroll />
      <div className="odally-home min-h-screen overflow-x-clip">
        {/* NAV */}
        <header
          ref={headerRef}
          className="sticky top-0 z-50 w-full px-4 pt-4 sm:pt-5"
          aria-label="Site header"
        >
          <nav
            className={`relative mx-auto flex h-14 w-full max-w-[920px] items-center gap-2 rounded-full bg-black pl-5 pr-2.5 text-white transition-shadow duration-300 ${
              scrolled ? "shadow-[0_12px_34px_-12px_rgba(0,0,0,0.55)]" : "shadow-[0_6px_20px_-12px_rgba(0,0,0,0.4)]"
            }`}
          >
            <a href="/" className="flex items-center" aria-label="Odally home">
              <OdallyLogo animated color="#ffffff" className="h-[22px] w-auto" />
            </a>

            <div className="ml-6 hidden items-center gap-7 md:flex">
              {NAV_LINKS.map((l) => (
                <a
                  key={l.href}
                  href={l.href}
                  className="text-[14.5px] font-medium tracking-[-0.01em] text-white/85 transition-colors hover:text-white"
                >
                  {l.label}
                </a>
              ))}
            </div>

            <a
              href="/dashboard"
              className="ml-auto hidden h-10 items-center justify-center rounded-full bg-white px-6 text-[14.5px] font-semibold tracking-[-0.01em] text-black transition-colors hover:bg-[#ecfbff] md:inline-flex"
            >
              Get Started
            </a>

            {/* Mobile toggle */}
            <button
              type="button"
              aria-label={menuOpen ? "Close menu" : "Open menu"}
              aria-expanded={menuOpen}
              onClick={(e) => {
                e.stopPropagation();
                setMenuOpen((o) => !o);
              }}
              className="ml-auto flex h-10 w-10 flex-col items-center justify-center gap-[5px] rounded-full md:hidden"
            >
              <span
                className={`block h-[2px] w-[18px] rounded-full bg-white transition-transform duration-200 ${
                  menuOpen ? "translate-y-[3.5px] rotate-45" : ""
                }`}
              />
              <span
                className={`block h-[2px] w-[18px] rounded-full bg-white transition-transform duration-200 ${
                  menuOpen ? "-translate-y-[3.5px] -rotate-45" : ""
                }`}
              />
            </button>

            {/* Mobile menu */}
            <div
              className={`absolute right-0 top-[calc(100%+10px)] w-[240px] flex-col rounded-3xl bg-black p-2.5 shadow-[0_18px_44px_-14px_rgba(0,0,0,0.55)] transition-all duration-200 md:hidden ${
                menuOpen ? "flex opacity-100 translate-y-0" : "pointer-events-none hidden -translate-y-1 opacity-0"
              }`}
            >
              {NAV_LINKS.map((l) => (
                <a
                  key={l.href}
                  href={l.href}
                  onClick={() => setMenuOpen(false)}
                  className="rounded-2xl px-4 py-3 text-[15px] font-medium text-white/90 transition-colors hover:bg-white/10"
                >
                  {l.label}
                </a>
              ))}
              <a
                href="/dashboard"
                onClick={() => setMenuOpen(false)}
                className="mt-1.5 rounded-full bg-white px-4 py-3 text-center text-[15px] font-semibold text-black"
              >
                Get Started
              </a>
            </div>
          </nav>
        </header>

        {/* HERO */}
        <section
          ref={heroRef}
          id="product"
          className="relative mx-auto grid w-full max-w-[1240px] items-center gap-14 px-5 pb-10 pt-14 sm:pt-20 lg:grid-cols-[1.02fr_1fr] lg:gap-10 lg:pt-24"
        >
          {/* ambient aura */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute right-[-10%] top-[-6%] -z-10 h-[620px] w-[620px] rounded-full opacity-70 blur-3xl"
            style={{ background: "radial-gradient(circle, rgba(56,198,236,0.28), rgba(56,198,236,0) 68%)" }}
          />

          {/* LEFT — copy */}
          <div className="relative z-10 text-center lg:text-left">
            <span className="odally-anim odally-anim-1 inline-flex items-center gap-2 rounded-full border border-[#ededed] bg-white px-3.5 py-1.5 text-[12.5px] font-semibold tracking-[-0.01em] text-[#2e2e2e] shadow-[0_1px_2px_rgba(0,0,0,0.03)]">
              <span className="relative flex h-1.5 w-1.5">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#38c6ec] opacity-60" />
                <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-[#38c6ec]" />
              </span>
              AI meeting agent · live in Google Meet
            </span>

            <h1
              data-hero-headline
              className="mt-6 text-[44px] font-[560] leading-[0.98] tracking-[-0.058em] text-black sm:text-[62px] lg:text-[74px]"
            >
              Let your meetings <span className="text-[#159fc5]">run themselves.</span>
            </h1>

            <p className="odally-anim odally-anim-3 mx-auto mt-6 max-w-[520px] text-[17px] leading-[1.5] tracking-[-0.025em] text-[#4a4a4a] sm:text-[19px] lg:mx-0">
              Schedule a meeting, choose what to present, and your AI agent shows up, shares its screen, presents, and reports back — so you don&apos;t have to.
            </p>

            <div className="odally-anim odally-anim-4 mt-9 flex flex-col items-center justify-center gap-3 sm:flex-row lg:justify-start">
              <a
                href="/dashboard"
                className="group inline-flex h-12 w-full items-center justify-center gap-2 rounded-full bg-black px-8 text-[15.5px] font-semibold tracking-[-0.01em] text-white transition-all hover:-translate-y-0.5 hover:shadow-[0_14px_30px_-12px_rgba(0,0,0,0.5)] sm:w-auto"
              >
                Get started free
                <span className="transition-transform group-hover:translate-x-0.5">→</span>
              </a>
              <a
                href="#how-it-works"
                className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-full border border-[#e3e3e3] bg-white px-7 text-[15.5px] font-semibold tracking-[-0.01em] text-black transition-colors hover:bg-[#f7f7f7] sm:w-auto"
              >
                <Play className="h-4 w-4 text-[#159fc5]" fill="currentColor" strokeWidth={0} />
                See how it works
              </a>
            </div>

            <div className="odally-anim odally-anim-5 mt-7 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-[13.5px] font-medium tracking-[-0.01em] text-[#8a8a8a] lg:justify-start">
              <span className="inline-flex items-center gap-1.5">
                <CheckDot /> 60 free credits
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckDot /> No card required
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckDot /> Cancel anytime
              </span>
            </div>
          </div>

          {/* RIGHT — live agent visual */}
          <div className="relative z-10 mx-auto w-full max-w-[560px] lg:mx-0">
            <div
              data-hero-visual
              className="relative overflow-hidden rounded-[20px] border border-[#1b1b1b] bg-[#0b0b0b] shadow-[0_50px_120px_-45px_rgba(2,72,105,0.6)]"
            >
              {/* window chrome */}
              <div className="flex items-center gap-2 border-b border-white/10 px-4 py-3">
                <span className="h-3 w-3 rounded-full bg-[#2e2e2e]" />
                <span className="h-3 w-3 rounded-full bg-[#2e2e2e]" />
                <span className="h-3 w-3 rounded-full bg-[#2e2e2e]" />
                <span className="ml-3 truncate text-[12px] font-medium text-white/45">Google Meet · Client Presentation</span>
                <span className="ml-auto flex items-center gap-1.5 rounded-full bg-white/5 px-2.5 py-1 text-[11px] font-medium text-white/70 ring-1 ring-white/10">
                  <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-[#38c6ec]" /> 48:12
                </span>
              </div>

              {/* stage */}
              <div className="relative aspect-[16/11] w-full bg-black">
                <video className="h-full w-full object-cover object-top" autoPlay muted loop playsInline poster={POSTER_URL}>
                  <source src={VIDEO_URL} type="video/mp4" />
                </video>

                {/* presenting badge */}
                <span className="absolute left-3 top-3 inline-flex items-center gap-1.5 rounded-full bg-black/70 px-3 py-1.5 text-[11.5px] font-semibold text-white backdrop-blur">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#38c6ec]" /> Presenting
                </span>

                {/* participant tiles */}
                <div className="absolute bottom-16 right-3 flex gap-2">
                  <div className="relative h-14 w-20 overflow-hidden rounded-lg bg-[#13303a] ring-2 ring-[#38c6ec]">
                    <div className="flex h-full w-full items-center justify-center text-[11px] font-bold text-[#8fe3fb]">Agent</div>
                    <span className="absolute bottom-1 left-1 h-1.5 w-1.5 rounded-full bg-[#38c6ec]" />
                  </div>
                  <div className="h-14 w-20 overflow-hidden rounded-lg bg-gradient-to-br from-[#3a3a44] to-[#1f1f26]">
                    <div className="flex h-full w-full items-center justify-center text-[11px] font-semibold text-white/60">You</div>
                  </div>
                </div>

                {/* control bar */}
                <div className="absolute inset-x-0 bottom-0 flex items-center justify-center gap-2 bg-gradient-to-t from-black/85 to-transparent py-3.5">
                  <ControlButton><Mic className="h-4 w-4" /></ControlButton>
                  <ControlButton><VideoIcon className="h-4 w-4" /></ControlButton>
                  <ControlButton active><MonitorUp className="h-4 w-4" /></ControlButton>
                  <ControlButton danger><PhoneOff className="h-4 w-4" /></ControlButton>
                </div>
              </div>
            </div>

            {/* floating status chips (desktop) */}
            <div
              data-float
              data-parallax
              data-depth="1.1"
              className="absolute -left-6 top-14 hidden items-center gap-2.5 rounded-2xl border border-[#ededed] bg-white/95 px-3.5 py-2.5 shadow-[0_18px_40px_-18px_rgba(2,72,105,0.4)] backdrop-blur lg:flex"
            >
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#e9fbf0] text-[#15a54a]">
                <Check className="h-4 w-4" strokeWidth={3} />
              </span>
              <span>
                <span className="block text-[12.5px] font-semibold tracking-[-0.01em] text-black">Joined Google Meet</span>
                <span className="block text-[11px] text-[#9a9a9a]">On time, automatically</span>
              </span>
            </div>

            <div
              data-float
              data-parallax
              data-depth="1.5"
              className="absolute -right-7 top-1/3 hidden items-center gap-2.5 rounded-2xl border border-[#ededed] bg-white/95 px-3.5 py-2.5 shadow-[0_18px_40px_-18px_rgba(2,72,105,0.4)] backdrop-blur lg:flex"
            >
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#ecfbff] text-[#159fc5]">
                <Play className="h-3.5 w-3.5" fill="currentColor" strokeWidth={0} />
              </span>
              <span>
                <span className="block text-[12.5px] font-semibold tracking-[-0.01em] text-black">Presenting now</span>
                <span className="block text-[11px] text-[#9a9a9a]">Product Demo.mp4</span>
              </span>
            </div>

            <div
              data-float
              data-parallax
              data-depth="0.7"
              className="absolute -bottom-5 left-6 hidden items-center gap-2.5 rounded-2xl border border-[#ededed] bg-white/95 px-3.5 py-2.5 shadow-[0_18px_40px_-18px_rgba(2,72,105,0.4)] backdrop-blur lg:flex"
            >
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#f4f0ff] text-[#7c5cff]">
                <Sparkles className="h-4 w-4" strokeWidth={2} />
              </span>
              <span>
                <span className="block text-[12.5px] font-semibold tracking-[-0.01em] text-black">Summary ready</span>
                <span className="block text-[11px] text-[#9a9a9a]">Recap &amp; follow-up drafted</span>
              </span>
            </div>
          </div>
        </section>

        <ParticleStory />
        <LandingSections />
      </div>
      <ScrollReveals />
    </>
  );
}

function CheckDot() {
  return (
    <svg viewBox="0 0 16 16" className="h-4 w-4 text-[#38c6ec]" aria-hidden="true">
      <circle cx="8" cy="8" r="8" fill="currentColor" />
      <path d="M4.6 8.1 7 10.4l4-4.6" fill="none" stroke="#fff" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function ControlButton({
  children,
  active,
  danger,
}: {
  children: ReactNode;
  active?: boolean;
  danger?: boolean;
}) {
  return (
    <span
      className={`flex h-9 w-9 items-center justify-center rounded-full ${
        danger
          ? "bg-[#e5484d] text-white"
          : active
          ? "bg-[#38c6ec] text-black"
          : "bg-white/10 text-white ring-1 ring-white/15"
      }`}
    >
      {children}
    </span>
  );
}
