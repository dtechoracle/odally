"use client";

import { gsap, MOTION_OK, SplitText, useGSAP } from "@/lib/gsap";

/**
 * Cinematic scroll choreography for the landing page. All of it is registered under
 * MOTION_OK, so reduced-motion users simply see the finished state.
 *
 *  h2                     headings rise into place line by line, once
 *  [data-reveal]          children fade/slide up, staggered
 *  [data-countup]         integer counts up from zero when it scrolls in
 *  [data-tilt-in]         a panel un-tilts (rotateX) as it arrives, scrubbed to scroll
 *  [data-marquee]         an infinite horizontal drift (content must be duplicated)
 *  [data-tilt]            a card leans toward the pointer in 3D
 */
export function ScrollReveals() {
  useGSAP(() => {
    gsap.matchMedia().add(MOTION_OK, () => {
      const cleanups: (() => void)[] = [];

      // Section headings.
      const headings = gsap.utils.toArray<HTMLElement>(".odally-home h2");
      const splits = headings.map((heading) =>
        SplitText.create(heading, {
          type: "lines,words",
          mask: "lines",
          autoSplit: true,
          onSplit: (self) =>
            gsap.from(self.words, {
              yPercent: 118,
              rotate: 4,
              duration: 1,
              stagger: 0.055,
              ease: "power4.out",
              scrollTrigger: { trigger: heading, start: "top 88%", once: true },
            }),
        }),
      );
      cleanups.push(() => splits.forEach((split) => split.revert()));

      // Content blocks — staggered fade-up.
      gsap.utils.toArray<HTMLElement>("[data-reveal]").forEach((group) => {
        const kids = group.children.length ? Array.from(group.children) : [group];
        gsap.from(kids, {
          autoAlpha: 0,
          y: 34,
          duration: 0.9,
          stagger: 0.08,
          ease: "power3.out",
          scrollTrigger: { trigger: group, start: "top 86%", once: true },
        });
      });

      // Counting stats.
      gsap.utils.toArray<HTMLElement>("[data-countup]").forEach((el) => {
        const to = Number(el.dataset.countup);
        if (Number.isNaN(to)) return;
        const obj = { v: 0 };
        el.textContent = "0";
        gsap.to(obj, {
          v: to,
          duration: 1.6,
          ease: "power2.out",
          snap: { v: 1 },
          onUpdate: () => (el.textContent = String(Math.round(obj.v))),
          scrollTrigger: { trigger: el, start: "top 90%", once: true },
        });
      });

      // Panels that un-tilt into place.
      gsap.utils.toArray<HTMLElement>("[data-tilt-in]").forEach((el) => {
        gsap.from(el, {
          scale: 0.86,
          rotateX: 16,
          transformPerspective: 1200,
          transformOrigin: "50% 0%",
          ease: "none",
          scrollTrigger: { trigger: el, start: "top 95%", end: "top 28%", scrub: 0.5 },
        });
      });

      // Infinite marquee.
      gsap.utils.toArray<HTMLElement>("[data-marquee]").forEach((track) => {
        const tween = gsap.to(track, { xPercent: -50, duration: 26, ease: "none", repeat: -1 });
        cleanups.push(() => tween.kill());
      });

      // Pointer-reactive 3D tilt on cards.
      gsap.utils.toArray<HTMLElement>("[data-tilt]").forEach((card) => {
        gsap.set(card, { transformPerspective: 900, transformOrigin: "50% 50%" });
        const rotY = gsap.quickTo(card, "rotationY", { duration: 0.5, ease: "power3.out" });
        const rotX = gsap.quickTo(card, "rotationX", { duration: 0.5, ease: "power3.out" });
        const lift = gsap.quickTo(card, "y", { duration: 0.5, ease: "power3.out" });
        const move = (event: PointerEvent) => {
          if (event.pointerType !== "mouse") return;
          const box = card.getBoundingClientRect();
          rotY(((event.clientX - box.left) / box.width - 0.5) * 9);
          rotX((0.5 - (event.clientY - box.top) / box.height) * 9);
          lift(-6);
        };
        const reset = () => {
          rotY(0);
          rotX(0);
          lift(0);
        };
        card.addEventListener("pointermove", move);
        card.addEventListener("pointerleave", reset);
        cleanups.push(() => {
          card.removeEventListener("pointermove", move);
          card.removeEventListener("pointerleave", reset);
        });
      });

      return () => cleanups.forEach((fn) => fn());
    });
  });

  return null;
}
