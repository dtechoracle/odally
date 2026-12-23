"use client";

import { useEffect, useRef, useState } from "react";
import { LandingSections } from "./LandingSections";
import { OdallyLogo } from "@/components/brand/OdallyLogo";
import { ScrollReveals } from "@/components/landing/ScrollReveals";
import { SmoothScroll } from "@/components/landing/SmoothScroll";
import { gsap, MOTION_OK, SplitText, useGSAP } from "@/lib/gsap";
import { createParticles, type ParticleState } from "@/components/landing/particle-renderer";
import { noise, word } from "@/components/landing/particle-shapes";
import { Play } from "lucide-react";

const NAV_LINKS = [
  { label: "Product", href: "#product" },
  { label: "How it works", href: "#how-it-works" },
  { label: "Pricing", href: "#pricing" },
  { label: "FAQ", href: "#faq" },
];

const pageStyles = `
@import url("https://fonts.googleapis.com/css2?family=Figtree:wght@100..900&display=swap");
@import url("https://fonts.googleapis.com/css2?family=Instrument+Serif:ital@0;1&display=swap");

.odally-serif {
  font-family: 'Instrument Serif', Georgia, 'Times New Roman', serif;
  font-weight: 400;
  letter-spacing: 0;
}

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
          className="relative mx-auto w-full max-w-[1180px] px-5 pb-16 pt-14 text-center sm:pt-20 lg:pt-24"
        >
          {/* ambient aura */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute left-1/2 top-24 -z-10 h-[560px] w-[820px] max-w-[94vw] -translate-x-1/2 rounded-full opacity-70 blur-3xl"
            style={{ background: "radial-gradient(ellipse at center, rgba(56,198,236,0.20), rgba(56,198,236,0) 70%)" }}
          />

          {/* copy */}
          <div className="relative z-10">
            <h1
              data-hero-headline
              className="mx-auto max-w-[16ch] text-[48px] font-[560] leading-[0.94] tracking-[-0.055em] text-black sm:text-[72px] lg:text-[86px]"
            >
              Let your meetings{" "}
              <span className="odally-serif italic font-normal tracking-[-0.01em] text-[#159fc5]">
                run themselves.
              </span>
            </h1>

            <p className="odally-anim odally-anim-3 mx-auto mt-6 max-w-[560px] text-[17px] leading-[1.5] tracking-[-0.025em] text-[#4a4a4a] sm:text-[19px]">
              Schedule a meeting, choose what to present, and your AI agent shows up, shares its screen, presents, and reports back — so you don&apos;t have to.
            </p>

            <div className="odally-anim odally-anim-4 mx-auto mt-8 flex max-w-[440px] flex-row items-center justify-center gap-2.5 sm:mt-9 sm:max-w-none sm:gap-3">
              <a
                href="/dashboard"
                className="group inline-flex h-11 flex-1 items-center justify-center gap-1.5 rounded-full bg-black px-4 text-[13.5px] font-semibold tracking-[-0.01em] text-white transition-all hover:-translate-y-0.5 hover:shadow-[0_14px_30px_-12px_rgba(0,0,0,0.5)] sm:h-12 sm:flex-none sm:gap-2 sm:px-8 sm:text-[15.5px]"
              >
                Get started free
                <span className="transition-transform group-hover:translate-x-0.5">→</span>
              </a>
              <a
                href="#how-it-works"
                className="inline-flex h-11 flex-1 items-center justify-center gap-1.5 rounded-full border border-[#e3e3e3] bg-white px-4 text-[13.5px] font-semibold tracking-[-0.01em] text-black transition-colors hover:bg-[#f7f7f7] sm:h-12 sm:flex-none sm:gap-2 sm:px-7 sm:text-[15.5px]"
              >
                <Play className="h-3.5 w-3.5 text-[#159fc5] sm:h-4 sm:w-4" fill="currentColor" strokeWidth={0} />
                See how it works
              </a>
            </div>

            <div aria-hidden="true" className="invisible mt-7 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-[13.5px] font-medium tracking-[-0.01em] text-[#8a8a8a]">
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

          {/* cursor-responsive particle story */}
          <HeroParticles />
        </section>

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

// Words the particle cloud forms, in order: scattered → Schedule → Present → Done → Odally.
const SHAPE_WORDS = ["Schedule", "Present", "Done", "Odally"];

/**
 * The particle story, re-cast as the hero centerpiece: one cloud of points morphs through
 * a scatter and the words Schedule → Present → Done → Odally, on an auto-loop, reacting to
 * the pointer. ~80% of the viewport, centered, dissolving into the page at the bottom.
 * Reduced-motion / no-WebGL users get the formed wordmark.
 */
function HeroParticles() {
  const root = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const [supported, setSupported] = useState(true);

  useGSAP(
    () => {
      const node = canvas.current;
      const host = root.current;
      if (!node || !host) return;

      const count = window.innerWidth < 768 ? 7000 : 15000;
      const font = getComputedStyle(document.body).fontFamily;
      const shapes = [noise(count), ...SHAPE_WORDS.map((w) => word(count, w, font))];
      const particles = createParticles(node, shapes);
      if (!particles) {
        setSupported(false);
        return;
      }

      const last = shapes.length - 1;
      const state: ParticleState = { stage: last, pointerX: 0, pointerY: 0, pointerOn: 0 };
      particles.resize();
      particles.draw(state, 0);
      const observer = new ResizeObserver(() => {
        particles.resize();
        particles.draw(state, 0);
      });
      observer.observe(node);

      const mm = gsap.matchMedia();

      mm.add(MOTION_OK, () => {
        state.stage = 0;

        // Loop forward then back (yoyo), holding on each formed word.
        const dwell = 0.95;
        const morph = 1.2;
        const tl = gsap.timeline({ repeat: -1, yoyo: true, defaults: { ease: "power1.inOut" } });
        tl.to(state, { stage: 0, duration: dwell });
        for (let i = 1; i <= last; i += 1) {
          tl.to(state, { stage: i, duration: morph });
          tl.to(state, { stage: i, duration: dwell });
        }

        const draw = (time: number) => particles.draw(state, time);
        gsap.ticker.add(draw);

        const visible = new IntersectionObserver(
          ([entry]) => (entry.isIntersecting ? tl.play() : tl.pause()),
          { threshold: 0 },
        );
        visible.observe(node);

        const move = (event: PointerEvent) => {
          const box = node.getBoundingClientRect();
          gsap.to(state, {
            pointerX: ((event.clientX - box.left) / box.width) * 2 - 1,
            pointerY: 1 - ((event.clientY - box.top) / box.height) * 2,
            pointerOn: 1,
            duration: 0.3,
            overwrite: "auto",
          });
        };
        const leave = () => gsap.to(state, { pointerOn: 0, duration: 0.7, overwrite: "auto" });
        host.addEventListener("pointermove", move);
        host.addEventListener("pointerleave", leave);

        return () => {
          gsap.ticker.remove(draw);
          visible.disconnect();
          host.removeEventListener("pointermove", move);
          host.removeEventListener("pointerleave", leave);
          tl.kill();
        };
      });

      return () => {
        observer.disconnect();
        particles.destroy();
      };
    },
    { scope: root },
  );

  // The black stage fades edge-to-edge into the white page along its lower third.
  const dissolve = "linear-gradient(to bottom, #000 0%, #000 84%, rgba(0,0,0,0) 100%)";

  return (
    <div ref={root} className="relative z-10 mx-auto mt-8 w-[90vw] max-w-[1120px] sm:mt-12 sm:w-[80vw]">
      <div
        className="relative aspect-[16/10] w-full overflow-hidden rounded-t-[28px] bg-black sm:aspect-[16/9]"
        style={{ WebkitMaskImage: dissolve, maskImage: dissolve }}
      >
        {/* ambient glow behind the cloud */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute left-1/2 top-[46%] h-[70%] w-[56%] -translate-x-1/2 -translate-y-1/2 rounded-full opacity-45 blur-3xl"
          style={{ background: "radial-gradient(circle, rgba(56,198,236,0.3), transparent 70%)" }}
        />
        {/* particles */}
        <canvas ref={canvas} aria-hidden="true" className="absolute inset-0 h-full w-full" />

        {!supported && (
          <div className="absolute inset-0 flex items-center justify-center px-8 text-center">
            <p className="odally-serif text-[clamp(1.6rem,4vw,2.6rem)] italic text-[#38c6ec]">That&apos;s Odally.</p>
          </div>
        )}
      </div>
    </div>
  );
}

