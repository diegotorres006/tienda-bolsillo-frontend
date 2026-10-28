import type { AppRuntime } from "../../app/runtime.ts";
import type { Actions } from "../../domain/types.ts";
import { createContactController } from "./contact-controller.ts";

export function createLandingController(ctx: AppRuntime) {
  const motion = window.matchMedia?.("(prefers-reduced-motion: reduce)");
  let paused = Boolean(motion?.matches);
  function goToSlide(next: number) {
    const carousel = document.querySelector(".hero-carousel");
    if (!carousel) return;
    const slides = [
      ...carousel.querySelectorAll<HTMLElement>("[data-hero-slide]"),
    ];
    if (
      slides.length < 2 ||
      !Number.isInteger(next) ||
      next < 0 ||
      next >= slides.length
    )
      return;
    slides.forEach((slide, index) => {
      slide.hidden = index !== next;
      slide.setAttribute("aria-hidden", String(slide.hidden));
      slide.toggleAttribute("inert", slide.hidden);
    });
    carousel
      .querySelectorAll("[data-hero-indicator]")
      .forEach((indicator, index) => {
        indicator.classList.toggle("is-active", index === next);
        indicator.setAttribute("aria-pressed", String(index === next));
      });
    const position = document.getElementById("hero-position");
    if (position) position.textContent = `${next + 1} de ${slides.length}`;
  }
  function rotate() {
    if (ctx.signal?.aborted) return;
    const carousel = document.querySelector(".hero-carousel");
    const photo = carousel?.querySelector(".hero-photo");
    if (
      paused ||
      ctx.route().page !== "web" ||
      document.hidden ||
      !carousel ||
      photo?.matches(":hover") ||
      carousel.contains(document.activeElement)
    )
      return;
    const slides = [
      ...carousel.querySelectorAll<HTMLElement>("[data-hero-slide]"),
    ];
    const current = slides.findIndex((slide) => !slide.hidden);
    if (slides.length < 2 || current < 0) return;
    goToSlide((current + 1) % slides.length);
  }
  const timer = window.setInterval(rotate, 2000);
  ctx.signal?.addEventListener("abort", () => window.clearInterval(timer), {
    once: true,
  });
  motion?.addEventListener(
    "change",
    (event) => {
      paused = event.matches;
    },
    { signal: ctx.signal },
  );
  let touchStartX = 0;
  let touchStartY = 0;
  window.addEventListener(
    "touchstart",
    (event: Event) => {
      const touchEvent = event as TouchEvent;
      if (ctx.route().page !== "web" || !touchEvent.touches?.[0]) return;
      const target = touchEvent.target as HTMLElement | null;
      if (target?.closest(".hero-carousel")) {
        touchStartX = touchEvent.touches[0].clientX;
        touchStartY = touchEvent.touches[0].clientY;
      }
    },
    { passive: true, signal: ctx.signal },
  );
  window.addEventListener(
    "touchend",
    (event: Event) => {
      const touchEvent = event as TouchEvent;
      if (ctx.route().page !== "web" || !touchEvent.changedTouches?.[0]) return;
      const target = touchEvent.target as HTMLElement | null;
      if (target?.closest(".hero-carousel")) {
        const deltaX = touchEvent.changedTouches[0].clientX - touchStartX;
        const deltaY = touchEvent.changedTouches[0].clientY - touchStartY;
        if (Math.abs(deltaX) > 40 && Math.abs(deltaX) > Math.abs(deltaY)) {
          const carousel = document.querySelector(".hero-carousel");
          if (!carousel) return;
          const slides = [
            ...carousel.querySelectorAll<HTMLElement>("[data-hero-slide]"),
          ];
          const current = slides.findIndex((slide) => !slide.hidden);
          if (slides.length < 2) return;
          if (deltaX < 0) {
            goToSlide((current + 1) % slides.length);
          } else {
            goToSlide((current - 1 + slides.length) % slides.length);
          }
        }
      }
    },
    { passive: true, signal: ctx.signal },
  );
  const actions: Actions = {
    "landing-hero-select": (target: HTMLElement) => {
      if (ctx.route().page !== "web") return;
      const slideIndex =
        target.getAttribute("data-slide") ??
        target.getAttribute("data-hero-indicator");
      if (slideIndex !== null) {
        goToSlide(Number(slideIndex));
      }
    },
  };
  return { actions, forms: createContactController(ctx).forms };
}
