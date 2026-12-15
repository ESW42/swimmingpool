// Comportements de toutes les pages. Le contenu est visible sans JS :
// les états de départ des animations sont posés au moment où elles commencent.
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';

gsap.registerPlugin(ScrollTrigger);

const root = document.documentElement;
const reduceMQ = window.matchMedia('(prefers-reduced-motion: reduce)');
const fine = window.matchMedia('(hover: hover) and (pointer: fine)');

/* ---------------- Menu mobile ---------------- */
function setupMenu() {
  const burger = document.querySelector('[data-burger]');
  const menu = document.getElementById('menu');
  if (!burger || !menu) return;
  let lastFocus = null;
  const open = (v) => {
    root.classList.toggle('menu-open', v);
    burger.setAttribute('aria-expanded', String(v));
    burger.setAttribute('aria-label', v ? 'Fermer le menu' : 'Ouvrir le menu');
    menu.toggleAttribute('inert', !v);
    if (v) {
      lastFocus = document.activeElement;
      window.__lenis?.stop();
      setTimeout(() => menu.querySelector('a')?.focus({ preventScroll: true }), 300);
    } else {
      window.__lenis?.start();
      (lastFocus || burger).focus({ preventScroll: true });
    }
  };
  burger.addEventListener('click', () => open(!root.classList.contains('menu-open')));
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && root.classList.contains('menu-open')) open(false);
  });
  menu.addEventListener('click', (e) => { if (e.target.closest('a')) open(false); });
}

/* ---------------- Navigation qui se range au défilement ---------------- */
function setupNavHide() {
  const nav = document.querySelector('.nav');
  if (!nav) return;
  let last = window.scrollY;
  const onScroll = () => {
    const y = window.scrollY;
    const goingDown = y > last + 4;
    const goingUp = y < last - 4;
    if (goingDown && y > 320 && !root.classList.contains('menu-open')) nav.classList.add('is-hidden');
    else if (goingUp || y < 120) nav.classList.remove('is-hidden');
    last = y;
  };
  window.addEventListener('scroll', onScroll, { passive: true });
  nav.addEventListener('focusin', () => nav.classList.remove('is-hidden'));
}

/* ---------------- Défilement doux ---------------- */
function setupLenis() {
  if (reduceMQ.matches) return null;
  const lenis = new Lenis({ duration: 1.15, easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)), anchors: { offset: -96 } });
  window.__lenis = lenis;
  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add((time) => lenis.raf(time * 1000));
  gsap.ticker.lagSmoothing(0);
  return lenis;
}

/* ---------------- Révélations ---------------- */
function setupReveals(mm) {
  mm.add('(prefers-reduced-motion: no-preference)', () => {
    // Titres : chaque ligne monte dans son masque
    gsap.utils.toArray('[data-lines]').forEach((el) => {
      const lines = el.querySelectorAll('.line-mask > span');
      if (!lines.length) return;
      ScrollTrigger.create({
        trigger: el, start: 'top 88%', once: true,
        onEnter: () => gsap.fromTo(lines, { yPercent: 108 }, { yPercent: 0, duration: 1.1, ease: 'expo.out', stagger: 0.08 }),
      });
    });
    // Blocs : léger tassement vertical, jamais caché à l'avance
    gsap.utils.toArray('[data-rise]').forEach((el) => {
      const rect = el.getBoundingClientRect();
      if (rect.top < window.innerHeight * 0.9) return;
      ScrollTrigger.create({
        trigger: el, start: 'top 92%', once: true,
        onEnter: () => gsap.fromTo(el, { y: 28, autoAlpha: 0.001 }, { y: 0, autoAlpha: 1, duration: 0.9, ease: 'power3.out', clearProps: 'transform,opacity,visibility' }),
      });
    });
    // Groupes : enfants en cascade dans l'ordre de lecture
    gsap.utils.toArray('[data-stagger]').forEach((el) => {
      const kids = Array.from(el.children);
      const rect = el.getBoundingClientRect();
      if (rect.top < window.innerHeight * 0.9) return;
      ScrollTrigger.create({
        trigger: el, start: 'top 90%', once: true,
        onEnter: () => gsap.fromTo(kids, { y: 22, autoAlpha: 0.001 }, { y: 0, autoAlpha: 1, duration: 0.8, ease: 'power3.out', stagger: Math.min(0.07, 0.5 / kids.length), clearProps: 'transform,opacity,visibility' }),
      });
    });
    // Photos : le cadre se dévoile de bas en haut, comme l'eau qui monte
    gsap.utils.toArray('[data-unveil]').forEach((el) => {
      const img = el.querySelector('img');
      ScrollTrigger.create({
        trigger: el, start: 'top 88%', once: true,
        onEnter: () => {
          gsap.fromTo(el, { clipPath: 'inset(100% 0% 0% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: 1.2, ease: 'expo.inOut', clearProps: 'clipPath' });
          if (img) gsap.fromTo(img, { scale: 1.12 }, { scale: 1, duration: 1.6, ease: 'expo.out' });
        },
      });
    });
    // Parallaxe douce sur certaines images
    gsap.utils.toArray('[data-drift]').forEach((el) => {
      const amt = parseFloat(el.dataset.drift || '8');
      gsap.fromTo(el, { yPercent: -amt / 2 }, { yPercent: amt / 2, ease: 'none', scrollTrigger: { trigger: el.parentElement, start: 'top bottom', end: 'bottom top', scrub: true } });
    });
  });
}

/* ---------------- Ouverture de la page ---------------- */
function setupIntro(mm) {
  mm.add('(prefers-reduced-motion: no-preference)', () => {
    const lines = document.querySelectorAll('[data-intro] .line-mask > span');
    const after = document.querySelectorAll('[data-intro-after]');
    const tl = gsap.timeline({ defaults: { ease: 'expo.out' } });
    if (lines.length) tl.fromTo(lines, { yPercent: 110 }, { yPercent: 0, duration: 1.2, stagger: 0.09 }, 0.15);
    if (after.length) tl.fromTo(after, { y: 18, autoAlpha: 0.001 }, { y: 0, autoAlpha: 1, duration: 0.9, stagger: 0.08, clearProps: 'transform,opacity,visibility' }, 0.45);
    const island = document.querySelector('.nav__island');
    if (island) tl.fromTo(island, { y: -24, autoAlpha: 0.001 }, { y: 0, autoAlpha: 1, duration: 1, clearProps: 'transform,opacity,visibility' }, 0.55);
  });
}

/* ---------------- Liste des métiers : aperçu photo qui suit le pointeur ---------------- */
function setupServiceList() {
  const list = document.querySelector('[data-service-list]');
  const preview = document.querySelector('[data-service-preview]');
  if (!list || !preview || !fine.matches) return;
  const imgs = preview.querySelectorAll('[data-for]');
  const xTo = gsap.quickTo(preview, 'x', { duration: 0.7, ease: 'power3.out' });
  const yTo = gsap.quickTo(preview, 'y', { duration: 0.7, ease: 'power3.out' });
  let active = null;
  list.addEventListener('pointermove', (e) => {
    const r = list.getBoundingClientRect();
    xTo(e.clientX - r.left);
    yTo(e.clientY - r.top);
  });
  list.querySelectorAll('[data-service]').forEach((row) => {
    row.addEventListener('pointerenter', () => {
      const id = row.dataset.service;
      if (id === active) return;
      active = id;
      preview.classList.add('is-on');
      imgs.forEach((im) => im.classList.toggle('is-on', im.dataset.for === id));
    });
  });
  list.addEventListener('pointerleave', () => { preview.classList.remove('is-on'); active = null; });
}

/* ---------------- Circuit hydraulique ---------------- */
function setupCircuit() {
  const box = document.querySelector('[data-circuit]');
  if (!box) return;
  const buttons = box.querySelectorAll('[data-part-btn]');
  const panels = box.querySelectorAll('[data-part]');
  const hot = box.querySelectorAll('[data-hot]');
  const select = (id) => {
    buttons.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.partBtn === id)));
    panels.forEach((p) => { p.hidden = p.dataset.part !== id; });
    hot.forEach((h) => h.classList.toggle('is-on', h.dataset.hot === id));
  };
  buttons.forEach((b) => b.addEventListener('click', () => select(b.dataset.partBtn)));
  hot.forEach((h) => {
    h.addEventListener('click', () => select(h.dataset.hot));
    h.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); select(h.dataset.hot); } });
  });
  box.classList.add('is-js');
  select(buttons[0]?.dataset.partBtn);
  // le flux ne circule que lorsque le schéma est à l'écran
  const io = new IntersectionObserver(([en]) => box.classList.toggle('is-flowing', en.isIntersecting && !reduceMQ.matches), { threshold: 0.2 });
  io.observe(box);
  const toggle = box.querySelector('[data-flow-toggle]');
  toggle?.addEventListener('click', () => {
    const paused = box.classList.toggle('is-paused');
    toggle.setAttribute('aria-pressed', String(paused));
    toggle.textContent = paused ? 'Relancer le flux' : 'Mettre le flux en pause';
  });
}

/* ---------------- Diagnostic ---------------- */
function setupDiagnostic() {
  document.querySelectorAll('[data-diag]').forEach((box) => {
    const btns = box.querySelectorAll('[data-symptom]');
    const outs = box.querySelectorAll('[data-answer]');
    const live = box.querySelector('[data-diag-live]');
    box.classList.add('is-js');
    const pick = (id, focus) => {
      btns.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.symptom === id)));
      outs.forEach((o) => { o.hidden = o.dataset.answer !== id; });
      const shown = box.querySelector(`[data-answer="${id}"]`);
      if (live && shown) live.textContent = shown.querySelector('h3')?.textContent || '';
      if (shown && !reduceMQ.matches) gsap.fromTo(shown.children, { y: 14, autoAlpha: 0.001 }, { y: 0, autoAlpha: 1, duration: 0.6, ease: 'power3.out', stagger: 0.05, clearProps: 'transform,opacity,visibility' });
      if (focus && shown && window.innerWidth < 900) shown.scrollIntoView({ behavior: reduceMQ.matches ? 'auto' : 'smooth', block: 'start' });
    };
    btns.forEach((b) => b.addEventListener('click', () => pick(b.dataset.symptom, true)));
    const fromHash = location.hash.replace('#', '');
    const initial = Array.from(btns).find((b) => b.dataset.symptom === fromHash) || btns[0];
    if (initial) pick(initial.dataset.symptom, false);
  });
}

/* ---------------- Sommaire actif ---------------- */
function setupToc() {
  const links = document.querySelectorAll('.toc a[href^="#"]');
  if (!links.length) return;
  const map = new Map();
  links.forEach((a) => { const t = document.querySelector(a.getAttribute('href')); if (t) map.set(t, a); });
  const io = new IntersectionObserver((entries) => {
    entries.forEach((en) => {
      if (en.isIntersecting) {
        links.forEach((l) => l.classList.remove('is-active'));
        map.get(en.target)?.classList.add('is-active');
      }
    });
  }, { rootMargin: '-30% 0px -60% 0px' });
  map.forEach((_, t) => io.observe(t));
}

/* ---------------- Formulaire de contact ---------------- */
function setupForm() {
  const form = document.querySelector('[data-contact-form]');
  if (!form) return;
  const status = form.querySelector('[data-form-status]');
  form.addEventListener('submit', async (e) => {
    if (!form.checkValidity()) return;
    const endpoint = form.getAttribute('action');
    if (!endpoint || endpoint.startsWith('mailto:')) return; // envoi par le client de messagerie
    e.preventDefault();
    const btn = form.querySelector('[type=submit]');
    btn.disabled = true;
    status.textContent = 'Envoi en cours…';
    try {
      const res = await fetch(endpoint, { method: 'POST', body: new FormData(form), headers: { Accept: 'application/json' } });
      if (!res.ok) throw new Error(String(res.status));
      form.reset();
      status.textContent = 'Merci, votre demande est partie. Nous vous rappelons sous 48 h ouvrées.';
    } catch {
      status.textContent = 'L’envoi n’a pas abouti. Appelez-nous ou écrivez-nous directement, nous répondrons vite.';
    } finally {
      btn.disabled = false;
    }
  });
}

/* ---------------- Bassin ---------------- */
async function setupWater() {
  const canvases = document.querySelectorAll('canvas[data-water]');
  if (!canvases.length) return;
  const run = async () => {
    const { initWater } = await import('./water.js');
    canvases.forEach((c) => {
      const api = initWater(c, { fillOnStart: c.dataset.water === 'hero' && !sessionStorage.getItem('aigo-filled'), interactive: true, ambient: true });
      if (!api) return;
      c.closest('.bassin')?.classList.add('is-live');
      if (c.dataset.water === 'hero') sessionStorage.setItem('aigo-filled', '1');
      const btn = c.closest('.bassin')?.querySelector('[data-water-pause]');
      if (btn) {
        btn.hidden = false;
        btn.addEventListener('click', () => {
          const p = btn.getAttribute('aria-pressed') !== 'true';
          btn.setAttribute('aria-pressed', String(p));
          btn.textContent = p ? 'Relancer l’eau' : 'Figer l’eau';
          api.setPaused(p);
        });
      }
    });
  };
  // après le premier rendu pour ne pas peser sur le LCP
  if ('requestIdleCallback' in window) requestIdleCallback(run, { timeout: 900 });
  else setTimeout(run, 300);
}

/* ---------------- Démarrage ---------------- */
function boot() {
  root.classList.add('js');
  setupMenu();
  setupNavHide();
  setupLenis();
  const mm = gsap.matchMedia();
  setupIntro(mm);
  setupReveals(mm);
  setupServiceList();
  setupCircuit();
  setupDiagnostic();
  setupToc();
  setupForm();
  setupWater();
  window.addEventListener('load', () => ScrollTrigger.refresh());
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
else boot();
