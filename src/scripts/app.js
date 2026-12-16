// Comportements de toutes les pages. Le contenu est visible sans JS :
// les états de départ des animations sont posés au moment où elles commencent,
// et uniquement quand le visiteur accepte le mouvement.
import { init as initMotion, getLenis } from './motion-core.js';
import { initMagnetic } from './magnetic.js';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SplitText } from 'gsap/SplitText';

const root = document.documentElement;
const reduceMQ = window.matchMedia('(prefers-reduced-motion: reduce)');
const fine = window.matchMedia('(hover: hover) and (pointer: fine)');

/* ---------------- Menu plein écran ---------------- */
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
      getLenis()?.stop();
      setTimeout(() => menu.querySelector('a')?.focus({ preventScroll: true }), 350);
    } else {
      getLenis()?.start();
      (lastFocus || burger).focus({ preventScroll: true });
    }
  };
  burger.addEventListener('click', () => open(!root.classList.contains('menu-open')));
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && root.classList.contains('menu-open')) open(false);
  });
  menu.addEventListener('click', (e) => { if (e.target.closest('a')) open(false); });
  // passage en grand écran : le menu n'a plus lieu d'être
  window.matchMedia('(min-width: 64em)').addEventListener('change', (e) => { if (e.matches && root.classList.contains('menu-open')) open(false); });
}

/* ---------------- Navigation : transparente sur la photo, pleine ensuite, rangée en descente ---------------- */
function setupNav() {
  const nav = document.querySelector('[data-nav]');
  if (!nav) return;
  const onPhoto = nav.hasAttribute('data-on-photo');
  const hero = document.querySelector('[data-hero]');
  let last = window.scrollY;
  let ticking = false;
  const update = () => {
    ticking = false;
    const y = window.scrollY;
    if (onPhoto) {
      const limit = hero ? hero.offsetHeight - nav.offsetHeight - 24 : 80;
      nav.classList.toggle('is-solid', y > limit);
    }
    if (y > last + 4 && y > 420 && !root.classList.contains('menu-open')) nav.classList.add('is-hidden');
    else if (y < last - 4 || y < 160) nav.classList.remove('is-hidden');
    last = y;
  };
  window.addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(update); } }, { passive: true });
  nav.addEventListener('focusin', () => nav.classList.remove('is-hidden'));
  update();
}

/* ---------------- Verre liquide : le reflet suit le pointeur ---------------- */
function setupGlass() {
  if (!fine.matches) return;
  document.addEventListener('pointermove', (e) => {
    const g = e.target.closest?.('.glass');
    if (!g) return;
    const r = g.getBoundingClientRect();
    g.style.setProperty('--mx', `${((e.clientX - r.left) / r.width) * 100}%`);
    g.style.setProperty('--my', `${((e.clientY - r.top) / r.height) * 100}%`);
  }, { passive: true });
}

/* ---------------- Héros : la photo se cadre en carte quand on descend ---------------- */
function setupHero(mm) {
  const hero = document.querySelector('[data-hero]');
  if (!hero) return;
  const frame = hero.querySelector('[data-hero-frame]');
  const img = frame?.querySelector('img');
  const content = hero.querySelector('[data-hero-content]');
  mm.add('(prefers-reduced-motion: no-preference) and (min-width: 48em)', () => {
    const tl = gsap.timeline({
      defaults: { ease: 'none' },
      scrollTrigger: { trigger: hero, start: 'top top', end: 'bottom top', scrub: 0.6 },
    });
    // transform seulement (compositeur) : pas de clip-path recalculé à chaque image
    if (frame) tl.fromTo(frame, { scale: 1, borderRadius: 0 }, { scale: 0.9, borderRadius: 28 }, 0);
    if (img) tl.fromTo(img, { scale: 1 }, { scale: 1.08 }, 0);
    if (content) tl.fromTo(content, { yPercent: 0 }, { yPercent: -18 }, 0);
    return () => { gsap.set([frame, img, content].filter(Boolean), { clearProps: 'transform,scale,borderRadius' }); };
  });
}

/* ---------------- Énoncé : les mots se « remplissent » à la lecture ---------------- */
function setupRead(mm) {
  const els = document.querySelectorAll('[data-read]');
  if (!els.length) return;
  mm.add('(prefers-reduced-motion: no-preference)', () => {
    const splits = [];
    els.forEach((el) => {
      const split = SplitText.create(el, { type: 'words', wordsClass: 'w', aria: 'none' });
      splits.push(split);
      // plancher de contraste : les mots « en attente » restent lisibles (≥ 3:1 en grand corps)
      const cs = getComputedStyle(root);
      gsap.fromTo(split.words, { color: cs.getPropertyValue('--ink-3').trim() || '#7a8286' }, {
        color: cs.getPropertyValue('--ink').trim() || '#0d1215', ease: 'none', stagger: 0.1,
        scrollTrigger: { trigger: el, start: 'top 82%', end: 'bottom 45%', scrub: true },
      });
    });
    return () => splits.forEach((s) => s.revert());
  });
}

/* ---------------- Formulaire : sujet présélectionné depuis l'URL ---------------- */
function setupSubject() {
  const sel = document.querySelector('[data-subject]');
  if (!sel) return;
  const v = new URLSearchParams(location.search).get('sujet');
  if (v && sel.querySelector(`option[value="${CSS.escape(v)}"]`)) sel.value = v;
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

/* ---------------- Démarrage ---------------- */
function startMotion() {
  initMotion({ lenis: { lerp: 0.16, wheelMultiplier: 1.05, anchors: { offset: -96 } }, pinMinWidth: '64em' });
  if (fine.matches) initMagnetic();
  const mm = gsap.matchMedia();
  setupHero(mm);
  setupRead(mm);
  setupCircuit();
  window.addEventListener('load', () => ScrollTrigger.refresh());
}

function boot() {
  root.classList.add('js');
  setupMenu();
  setupNav();
  setupGlass();
  setupDiagnostic();
  setupToc();
  setupForm();
  setupSubject();
  // Les découpes en lignes/mots (SplitText) se mesurent avec la vraie police :
  // on attend Boska/Switzer (plafond 1,2 s) pour ne jamais redécouper après coup.
  const fontsReady = document.fonts ? document.fonts.ready : Promise.resolve();
  let started = false;
  const go = () => { if (!started) { started = true; startMotion(); } };
  fontsReady.then(go, go);
  setTimeout(go, 1200);
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
else boot();
