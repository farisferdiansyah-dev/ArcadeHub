"use client";

import { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { motion, useReducedMotion } from "motion/react";

let scrollTriggerRegistered = false;

function isBrowserAnimated(): boolean {
  if (typeof window === "undefined") return false;
  if (typeof window.matchMedia !== "function") return false;
  if (navigator.userAgent.toLowerCase().includes("jsdom")) return false;
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return false;
  if (!scrollTriggerRegistered) {
    gsap.registerPlugin(ScrollTrigger);
    scrollTriggerRegistered = true;
  }
  return true;
}

interface MangaWordRevealProps {
  as?: "h1" | "h2" | "h3";
  text: string;
  id?: string;
  className?: string;
}

export function MangaWordReveal({
  as = "h2",
  text,
  id,
  className = "",
}: MangaWordRevealProps) {
  const containerRef = useRef<HTMLHeadingElement | null>(null);
  const words = text.trim().split(/\s+/);

  useEffect(() => {
    const el = containerRef.current;
    if (!el || !isBrowserAnimated()) return;

    const isMobile = window.innerWidth < 640;
    const ctx = gsap.context(() => {
      const targets = el.querySelectorAll("[data-manga-word]");
      gsap.from(targets, {
        yPercent: isMobile ? 35 : 80,
        opacity: 0,
        duration: isMobile ? 0.35 : 0.55,
        stagger: isMobile ? 0.025 : 0.045,
        ease: "power3.out",
        clearProps: "transform,opacity",
        scrollTrigger: {
          trigger: el,
          start: "top 90%",
          once: true,
        },
      });
    }, el);

    return () => ctx.revert();
  }, [text]);

  const Tag = as;

  return (
    <Tag ref={containerRef} id={id} className={className}>
      {words.map((word, idx) => (
        <span key={`${word}-${idx}`} className="inline-block overflow-hidden align-top">
          <span data-manga-word className="inline-block">
            {word}
          </span>
          {idx < words.length - 1 ? "\u00A0" : ""}
        </span>
      ))}
    </Tag>
  );
}

interface MangaSectionProps {
  children: React.ReactNode;
  id?: string;
  ariaLabelledBy?: string;
  className?: string;
}

export function MangaSection({
  children,
  id,
  ariaLabelledBy,
  className = "",
}: MangaSectionProps) {
  const sectionRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    const el = sectionRef.current;
    if (!el || !isBrowserAnimated()) return;

    const isMobile = window.innerWidth < 640;
    const ctx = gsap.context(() => {
      gsap.from(el, {
        y: isMobile ? 10 : 22,
        opacity: 0,
        duration: isMobile ? 0.32 : 0.55,
        ease: "power2.out",
        clearProps: "transform,opacity",
        scrollTrigger: {
          trigger: el,
          start: "top 90%",
          once: true,
        },
      });
    }, el);

    return () => ctx.revert();
  }, []);

  return (
    <section
      ref={sectionRef}
      id={id}
      aria-labelledby={ariaLabelledBy}
      className={className}
    >
      {children}
    </section>
  );
}

interface MangaCardMotionProps {
  children: React.ReactNode;
  index?: number;
  className?: string;
}

export function MangaCardMotion({
  children,
  index = 0,
  className = "",
}: MangaCardMotionProps) {
  const cardRef = useRef<HTMLDivElement | null>(null);
  const reduced = useReducedMotion();
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    setHydrated(true);

    const el = cardRef.current;
    if (!el || !isBrowserAnimated()) return;

    const isMobile = window.innerWidth < 640;
    const ctx = gsap.context(() => {
      gsap.from(el, {
        y: isMobile ? 8 : 16,
        opacity: 0,
        duration: isMobile ? 0.28 : 0.42,
        delay: Math.min(index * 0.055, 0.24),
        ease: "power2.out",
        clearProps: "transform,opacity",
        scrollTrigger: {
          trigger: el,
          start: "top 92%",
          once: true,
        },
      });
    }, el);

    return () => ctx.revert();
  }, [index]);

  const enableInteractiveMotion = hydrated && !reduced;

  return (
    <motion.div
      ref={cardRef}
      whileHover={enableInteractiveMotion ? { x: -2, y: -2 } : undefined}
      whileTap={enableInteractiveMotion ? { x: 1, y: 1, scale: 0.99 } : undefined}
      className={className}
    >
      {children}
    </motion.div>
  );
}
