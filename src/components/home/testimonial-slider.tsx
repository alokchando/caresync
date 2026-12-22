"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  ChevronLeftIcon,
  ChevronRightIcon,
  QuoteIcon,
  StarIcon,
} from "lucide-react";

import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { getInitials } from "@/lib/auth-shared";

type Testimonial = {
  name: string;
  meta: string;
  quote: string;
  avatarClassName: string;
};

const TESTIMONIALS: Testimonial[] = [
  {
    name: "Rahim Uddin",
    meta: "Cardiology patient · Dhaka",
    quote:
      "I booked a cardiology follow-up during my lunch break. The slot was confirmed right after payment, and Dr. Imran walked me through my blood pressure plan without rushing.",
    avatarClassName:
      "bg-emerald-500/10 text-emerald-700 dark:bg-emerald-400/10 dark:text-emerald-300",
  },
  {
    name: "Nusrat Chowdhury",
    meta: "Dermatology patient · Chattogram",
    quote:
      "My acne had been getting worse for months. Dr. Farzana gave me a simple routine that actually fit my day, and my skin has finally started to settle down.",
    avatarClassName:
      "bg-amber-500/10 text-amber-700 dark:bg-amber-400/10 dark:text-amber-300",
  },
  {
    name: "Arif Mahmud",
    meta: "Parent · Pediatrics, Sylhet",
    quote:
      "I found a pediatrician for my daughter's fever at 9 PM and had an appointment the next morning. Having her prescription saved in one place is a lifesaver.",
    avatarClassName:
      "bg-sky-500/10 text-sky-700 dark:bg-sky-400/10 dark:text-sky-300",
  },
  {
    name: "Shamima Nasrin",
    meta: "Neurology patient · Dhaka",
    quote:
      "After years of recurring migraines, I finally had a doctor listen carefully and help me track my triggers. The visit summary made my follow-up much easier.",
    avatarClassName:
      "bg-violet-500/10 text-violet-700 dark:bg-violet-400/10 dark:text-violet-300",
  },
];

const AUTOPLAY_MS = 6500;

const slideVariants = {
  enter: (direction: number) => ({
    opacity: 0,
    x: direction >= 0 ? 28 : -28,
  }),
  center: { opacity: 1, x: 0 },
  exit: (direction: number) => ({
    opacity: 0,
    x: direction >= 0 ? -28 : 28,
  }),
};

export function TestimonialSlider() {
  const shouldReduceMotion = useReducedMotion();
  const reduceMotion = Boolean(shouldReduceMotion);
  const [[index, direction], setSlide] = useState<[number, number]>([0, 0]);
  const [paused, setPaused] = useState(false);
  const total = TESTIMONIALS.length;

  useEffect(() => {
    if (paused || reduceMotion) return;

    const timer = window.setInterval(() => {
      setSlide(([current]) => [(current + 1) % total, 1]);
    }, AUTOPLAY_MS);

    return () => window.clearInterval(timer);
  }, [paused, reduceMotion, total]);

  function goTo(nextIndex: number) {
    const normalized = ((nextIndex % total) + total) % total;
    if (normalized === index) return;
    setSlide([normalized, normalized > index ? 1 : -1]);
  }

  function goNext() {
    setSlide(([current]) => [(current + 1) % total, 1]);
  }

  function goPrevious() {
    setSlide(([current]) => [(current - 1 + total) % total, -1]);
  }

  const active = TESTIMONIALS[index];

  return (
    <section
      id="patient-stories"
      aria-labelledby="testimonials-title"
      className="border-t border-border/60"
    >
      <div className="mx-auto grid w-full max-w-6xl gap-10 px-4 py-14 sm:px-6 sm:py-16 lg:grid-cols-[0.8fr_1.2fr] lg:items-center">
        <div className="max-w-xl">
          <p className="text-xs font-semibold tracking-wide text-emerald-700 uppercase dark:text-emerald-400">
            Patient stories
          </p>
          <h2
            id="testimonials-title"
            className="mt-2 text-2xl font-semibold tracking-tight text-balance sm:text-3xl"
          >
            Care that patients talk about
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-muted-foreground sm:text-base">
            Stories from patients and families who found a doctor, booked a
            slot, and kept their follow-up visits on track with CareSync.
          </p>
          <div className="mt-5 inline-flex items-center gap-2 rounded-full border border-border/70 bg-muted/40 px-3.5 py-1.5 text-xs font-medium text-muted-foreground">
            <span className="flex items-center gap-0.5 text-amber-500" aria-hidden="true">
              {[0, 1, 2, 3, 4].map((star) => (
                <StarIcon key={star} className="size-3.5 fill-current" />
              ))}
            </span>
            4.9 out of 5 from post-visit feedback
          </div>
        </div>

        <div
          role="region"
          aria-roledescription="carousel"
          aria-label="Patient testimonials"
          onMouseEnter={() => setPaused(true)}
          onMouseLeave={() => setPaused(false)}
          onFocusCapture={() => setPaused(true)}
          onBlurCapture={(event) => {
            if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
              setPaused(false);
            }
          }}
          className="rounded-3xl border border-border/70 bg-card p-6 text-card-foreground shadow-xl shadow-emerald-950/5 sm:p-8 dark:shadow-black/30"
        >
          <div className="flex items-center justify-between gap-3">
            <span
              aria-hidden="true"
              className="flex size-10 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-700 dark:bg-emerald-400/10 dark:text-emerald-300"
            >
              <QuoteIcon className="size-5" />
            </span>
            <div
              className="flex items-center gap-0.5 text-amber-500"
              aria-label="Rated 5 out of 5 stars"
            >
              {[0, 1, 2, 3, 4].map((star) => (
                <StarIcon
                  key={star}
                  aria-hidden="true"
                  className="size-4 fill-current"
                />
              ))}
            </div>
          </div>

          <div className="mt-5 min-h-[13rem] sm:min-h-[10.5rem]">
            <AnimatePresence mode="wait" initial={false} custom={direction}>
              <motion.figure
                key={index}
                custom={direction}
                variants={slideVariants}
                initial="enter"
                animate="center"
                exit="exit"
                transition={{
                  duration: reduceMotion ? 0 : 0.32,
                  ease: "easeOut",
                }}
                role="group"
                aria-roledescription="slide"
                aria-label={`${index + 1} of ${total}`}
              >
                <blockquote className="text-base leading-relaxed text-foreground sm:text-lg">
                  &ldquo;{active.quote}&rdquo;
                </blockquote>
                <figcaption className="mt-6 flex items-center gap-3">
                  <Avatar size="lg" className="size-11">
                    <AvatarFallback
                      className={`text-sm font-semibold ${active.avatarClassName}`}
                    >
                      {getInitials(active.name)}
                    </AvatarFallback>
                  </Avatar>
                  <div>
                    <p className="text-sm font-semibold tracking-tight">
                      {active.name}
                    </p>
                    <p className="mt-0.5 text-xs text-muted-foreground">
                      {active.meta}
                    </p>
                  </div>
                </figcaption>
              </motion.figure>
            </AnimatePresence>
          </div>

          <div className="mt-6 flex items-center justify-between gap-3 border-t border-border/60 pt-4">
            <Button
              type="button"
              variant="outline"
              size="icon"
              aria-label="Previous testimonial"
              onClick={goPrevious}
              className="size-9 rounded-full"
            >
              <ChevronLeftIcon aria-hidden="true" />
            </Button>

            <div className="flex items-center gap-2">
              <div className="flex items-center gap-1.5">
                {TESTIMONIALS.map((testimonial, dotIndex) => (
                  <button
                    key={testimonial.name}
                    type="button"
                    aria-label={`Show testimonial ${dotIndex + 1}: ${testimonial.name}`}
                    aria-current={dotIndex === index ? "true" : undefined}
                    onClick={() => goTo(dotIndex)}
                    className={`h-2 rounded-full transition-all focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:outline-none ${
                      dotIndex === index
                        ? "w-6 bg-emerald-600 dark:bg-emerald-400"
                        : "w-2 bg-border hover:bg-muted-foreground/50"
                    }`}
                  />
                ))}
              </div>
              <span className="ml-1 text-xs font-medium text-muted-foreground tabular-nums">
                {index + 1} / {total}
              </span>
            </div>

            <Button
              type="button"
              variant="outline"
              size="icon"
              aria-label="Next testimonial"
              onClick={goNext}
              className="size-9 rounded-full"
            >
              <ChevronRightIcon aria-hidden="true" />
            </Button>
          </div>
        </div>
      </div>
    </section>
  );
}
