/* ================================================================
   halaman/beranda/skrip.js — TKJ XI-9 | Homepage Scripts
   Optimized for Astro - Pre-rendered content
   ================================================================ */
"use strict";

import {
  initReveal,
  animateTyping,
  animateCounter,
  enableFocusTrap,
  disableFocusTrap,
} from './alat.js';

document.addEventListener("DOMContentLoaded", () => {
  mulaiHalamanIndeks();
});

function mulaiHalamanIndeks() {
  const intro = document.getElementById("intro");
  const main = document.getElementById("main-content");

  if (main) main.style.visibility = "visible";
  tampilkanKontenIndeks();

  if (!intro) return;

  let alreadyShown = false;
  try {
    alreadyShown = sessionStorage.getItem("tkj-intro-notice-seen") === "1";
  } catch {
    // Storage may be disabled; the notice remains dismissible.
  }

  if (alreadyShown) {
    intro.remove();
    return;
  }

  jalankanIntroTerminal(intro);
}

function jalankanIntroTerminal(intro) {
  const skip = document.getElementById("intro-skip");
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  let timer = null;

  const closeIntro = () => {
    if (timer !== null) window.clearTimeout(timer);
    intro.classList.add("out");
    intro.setAttribute("aria-hidden", "true");
    try {
      sessionStorage.setItem("tkj-intro-notice-seen", "1");
    } catch {
      // Dismissal is still effective for this page view.
    }
    window.setTimeout(() => intro.remove(), reducedMotion ? 0 : 220);
  };

  skip?.addEventListener("click", closeIntro, { once: true });
  timer = window.setTimeout(closeIntro, reducedMotion ? 700 : 4200);
}

function tampilkanKontenIndeks() {
  // Stats animation
  const stats = document.querySelectorAll(".stat-num[data-target]");
  stats.forEach(el => animateCounter(el, parseInt(el.dataset.target, 10), 1200, el.dataset.suffix || ""));

  // Slogan typing
  const slogan = document.getElementById("slogan-pahlawan");
  if (slogan) {
    const text = slogan.dataset.fallback || slogan.textContent || "";
    animateTyping(slogan, text);
  }

  // Teacher bars
  const bars = document.querySelectorAll(".bar-fill[data-level]");
  setTimeout(() => {
    bars.forEach(bar => bar.style.width = bar.dataset.level + "%");
  }, 400);

  initReveal();
  initKenaliKamiIntro();
}

function initKenaliKamiIntro() {
  const trigger = document.querySelector('.hero-cta a[href*="developer"]');
  const modal = document.getElementById("about-intro-modal");
  if (!trigger || !modal) return;

  const panel = modal.querySelector(".panel-modal-halaman");
  const confirmBtn = document.getElementById("about-intro-confirm");
  const dismissBtn = document.getElementById("about-intro-dismiss");
  const tutupBtn = modal.querySelector(".tutup-modal");

  const showModal = () => {
    modal.classList.add("terlihat");
    document.body.style.overflow = "hidden";
    enableFocusTrap(panel);
    confirmBtn?.focus();
  };

  const hideModal = () => {
    modal.classList.remove("terlihat");
    document.body.style.overflow = "";
    disableFocusTrap();
    trigger.focus();
  };

  trigger.addEventListener("click", (e) => {
    e.preventDefault();
    showModal();
  });

  [tutupBtn, dismissBtn, modal].forEach(el => {
    el?.addEventListener("click", (e) => {
      if (e.target === el || el === tutupBtn || el === dismissBtn) hideModal();
    });
  });

  confirmBtn?.addEventListener("click", () => {
    hideModal();
    window.location.href = trigger.href;
  });
}
