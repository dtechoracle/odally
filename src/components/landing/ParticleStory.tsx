"use client";

import { useRef } from "react";
import { gsap, MOTION_OK, ScrollTrigger, SplitText, useGSAP } from "@/lib/gsap";
import { createParticles, type ParticleState } from "./particle-renderer";
import { calendar, check, noise, play, wordmark } from "./particle-shapes";

const lines = [
  { text: "Every week, meetings eat your hours.", note: "And you don't need to be in all of them." },
  { text: "So you schedule it once.", note: "Pick the time, drop in the meeting link." },
  { text: "Your agent shows up and presents.", note: "It joins on cue and plays your material." },
  { text: "Then it's simply done.", note: "You get a summary — and your time back." },
  { text: "That's Odally.", note: "Meetings that run themselves." },
];

const storyStyles = `
.odally-story { min-height: 100svh; }
.odally-story[data-live] { height: 100svh; }
.odally-story__canvas { opacity: .45; transition: opacity .7s ease; }
.odally-story[data-live] .odally-story__canvas { opacity: 1; }
.odally-story[data-live] .odally-story__line { grid-area: 1 / 1; }
`;

/** Scroll turns one cloud of particles from noise into a calendar, a play button, a check and the name. */
export function ParticleStory() {
  const root = useRef<HTMLElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);

  useGSAP(
    () => {
      const section = root.current;
      const node = canvas.current;
      if (!section || !node) return;

      const count = innerWidth < 768 ? 9000 : 20000;
      const font = getComputedStyle(document.body).fontFamily;
      const particles = createParticles(node, [
        noise(count),
        calendar(count),
        play(count),
        check(count),
        wordmark(count, font),
      ]);

      const state: ParticleState = { stage: lines.length - 1, pointerX: 0, pointerY: 0, pointerOn: 0 };
      const observer = new ResizeObserver(() => {
        particles?.resize();
        particles?.draw(state, 0);
      });
      observer.observe(node);

      gsap.matchMedia().add(MOTION_OK, () => {
        section.dataset.live = "";
        state.stage = 0;
        const items = gsap.utils.toArray<HTMLElement>("[data-line]");
        const splits = items.map((item) =>
          SplitText.create(item.querySelector("[data-text]"), { type: "words,chars" }),
        );
        const tl = gsap.timeline({
          defaults: { ease: "none" },
          scrollTrigger: {
            trigger: section,
            start: "top top",
            end: () => `+=${innerHeight * 5.5}`,
            pin: true,
            scrub: 0.6,
            invalidateOnRefresh: true,
          },
        });
        items.forEach((item, i) => {
          const at = i * 2;
          const note = item.querySelector("[data-note]");
          const { chars } = splits[i];
          if (i > 0) {
            tl.to(state, { stage: i, duration: 1.15, ease: "power1.inOut" }, at - 1.15);
            tl.from(
              chars,
              { yPercent: 130, rotateX: -90, autoAlpha: 0, duration: 0.4, stagger: { amount: 0.3, from: "random" }, ease: "power3.out" },
              at - 0.55,
            );
            tl.from(note, { autoAlpha: 0, y: 14, duration: 0.25 }, at - 0.1);
          }
          if (i < items.length - 1) {
            tl.to(
              chars,
              { yPercent: -130, rotateX: 90, autoAlpha: 0, duration: 0.35, stagger: { amount: 0.2, from: "random" }, ease: "power2.in" },
              at + 0.8,
            );
            tl.to(note, { autoAlpha: 0, y: -14, duration: 0.25 }, at + 0.8);
          }
        });
        tl.to({}, { duration: 0.8 });

        const draw = (time: number) => particles?.draw(state, time);
        const visible = ScrollTrigger.create({
          trigger: section,
          start: "top bottom",
          end: () => `+=${innerHeight * 7.5}`,
          onToggle: ({ isActive }) => (isActive ? gsap.ticker.add(draw) : gsap.ticker.remove(draw)),
        });
        if (visible.isActive) gsap.ticker.add(draw);

        const move = (event: PointerEvent) => {
          const box = node.getBoundingClientRect();
          gsap.to(state, {
            pointerX: ((event.clientX - box.left) / box.width) * 2 - 1,
            pointerY: 1 - ((event.clientY - box.top) / box.height) * 2,
            duration: 0.25,
            overwrite: "auto",
          });
          gsap.to(state, { pointerOn: 1, duration: 0.3, overwrite: "auto" });
        };
        const leave = () => gsap.to(state, { pointerOn: 0, duration: 0.8, overwrite: "auto" });
        section.addEventListener("pointermove", move);
        section.addEventListener("pointerdown", move);
        for (const name of ["pointerleave", "pointerup", "pointercancel"] as const)
          section.addEventListener(name, leave);

        return () => {
          gsap.ticker.remove(draw);
          visible.kill();
          section.removeEventListener("pointermove", move);
          section.removeEventListener("pointerdown", move);
          for (const name of ["pointerleave", "pointerup", "pointercancel"] as const)
            section.removeEventListener(name, leave);
          splits.forEach((split) => split.revert());
          delete section.dataset.live;
          state.stage = lines.length - 1;
        };
      });

      return () => {
        observer.disconnect();
        particles?.destroy();
      };
    },
    { scope: root },
  );

  return (
    <section
      ref={root}
      aria-label="How Odally works, from raw hours to a meeting that runs itself"
      className="odally-story group relative overflow-hidden bg-black text-white"
    >
      <style>{storyStyles}</style>
      <canvas ref={canvas} aria-hidden="true" className="odally-story__canvas absolute inset-0 size-full" />
      <div className="relative mx-auto grid min-h-svh w-full max-w-[1000px] content-end gap-10 px-6 pb-32 pt-28 lg:pb-16">
        {lines.map((line) => (
          <div
            key={line.text}
            data-line
            className="odally-story__line pointer-events-none text-center"
            style={{ perspective: 800 }}
          >
            <p
              data-text
              className="mx-auto max-w-[14ch] text-[clamp(2rem,6vw,4.75rem)] font-[520] leading-[1.02] tracking-[-0.05em]"
            >
              {line.text}
            </p>
            <p data-note className="mt-4 text-[17px] tracking-[-0.02em] text-[#9fb3bd]">
              {line.note}
            </p>
          </div>
        ))}
      </div>
    </section>
  );
}
