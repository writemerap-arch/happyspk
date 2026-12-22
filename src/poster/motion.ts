import gsap from 'gsap';

import type { ClientConfig } from '../types';
import { SequenceCanvas, type FrameSequence } from '../sequence';
import { reducedMotion } from '../motion';

const phone = () => window.matchMedia('(max-width: 899px)').matches;

export function intro() {
  if (reducedMotion) return;
  const tl = gsap.timeline({ defaults: { ease: 'expo.out' } });
  tl.from('.pstage__line > span', { yPercent: 105, duration: 1.2, stagger: 0.1 }, 0.1)
    .from('.pstage__frame', { y: '-60vh', rotate: -7, duration: 1.0, ease: 'bounce.out' }, 0.25)
    .from('.pstage__script', { scale: 0.4, opacity: 0, rotate: -16, duration: 0.7, ease: 'back.out(2.4)' }, 1.0)
    .from('.pstage__star', { scale: 0, rotate: -120, duration: 0.8, ease: 'back.out(1.8)' }, 1.15)
    .from('.pstage__copy > *, .pstage__buy', { y: 30, opacity: 0, duration: 0.8, stagger: 0.09, clearProps: 'transform,opacity' }, 1.05)
    .from('.pnav > *', { y: -24, opacity: 0, duration: 0.6, stagger: 0.05, clearProps: 'all' }, 1.05);
}

export function setupPoster(cfg: ClientConfig, seq: FrameSequence | null) {
  setupStage(cfg, seq);
  document.querySelectorAll<HTMLElement>('[data-lineup]').forEach(setupLineup);
  setupBuilderBurger(seq);
  setupPhoneMenu();
  if (reducedMotion) return;
  // posters swing up onto the wall
  gsap.utils.toArray<HTMLElement>('[data-poster]').forEach((el, i) =>
    gsap.from(el, { yPercent: 28, rotate: i % 2 ? 5 : -5, duration: 1, delay: phone() ? 0 : i * 0.09, ease: 'expo.out', clearProps: 'transform', scrollTrigger: { trigger: '.pdeals', start: 'top 62%', once: true } }),
  );
  gsap.from('.poster__price', { scale: 0, rotate: -60, duration: 0.7, delay: 0.55, stagger: 0.12, ease: 'back.out(2)', clearProps: 'transform', scrollTrigger: { trigger: '.pdeals', start: 'top 62%', once: true } });
  gsap.from('.pfoot__word', { yPercent: 60, ease: 'none', scrollTrigger: { trigger: '.pfoot', start: 'top bottom', end: 'bottom bottom', scrub: true } });
}

/** One pinned shot: the giant title parts, the lights go down, the burger opens, is labelled, and closes on "add to order". */
function setupStage(cfg: ClientConfig, seq: FrameSequence | null) {
  const root = document.querySelector('.pstage') as HTMLElement | null;
  if (!root) return;
  const canvas = root.querySelector<HTMLCanvasElement>('[data-reel="stage"]');
  const reel = seq && canvas ? new SequenceCanvas(canvas, seq, { fit: 'contain' }) : null;
  const film = { p: 0 };
  const draw = () => reel?.draw(film.p);
  reel?.draw(0, true);
  const small = phone();
  if (reducedMotion) {
    gsap.set(root.querySelectorAll('.pstage__buy, .pstage__words'), { display: 'none' });
    return;
  }
  const labels = gsap.utils.toArray<HTMLElement>('.plabel');
  const words = gsap.utils.toArray<HTMLElement>('.pstage__words span');
  gsap.set('.pstage__buy', { autoAlpha: 0 });
  const tl = gsap.timeline({
    defaults: { ease: 'none' },
    scrollTrigger: { trigger: root, start: 'top top', end: () => `+=${window.innerHeight * (small ? 2.6 : 3.2)}`, pin: '.pstage__pin', scrub: 0.5, invalidateOnRefresh: true },
    onUpdate: draw,
  });
  const rest = getComputedStyle(root).getPropertyValue('--rest');
  tl.fromTo('.pstage__frame canvas', { scale: Number(rest) || 1.2, yPercent: small ? 6 : 13 }, { scale: 1, yPercent: 0, duration: 0.3, ease: 'power1.inOut' }, 0)
    .to(film, { p: 0.55, duration: 0.36 }, 0.02)
    .to('.pstage__line:nth-of-type(even)', { xPercent: -130, duration: 0.24, ease: 'power2.in' }, 0.02)
    .to('.pstage__line:nth-of-type(odd)', { xPercent: 130, duration: 0.24, ease: 'power2.in' }, 0.02)
    .to('.pstage__script', { opacity: 0, y: -80, duration: 0.1 }, 0.02)
    .to('.pstage__copy', { autoAlpha: 0, y: 50, duration: 0.1 }, 0.02)
    .to('.pstage__star', { scale: 0, rotate: 90, duration: 0.09, ease: 'power2.in' }, 0.02)
    .to('.pstage__shadow', { opacity: 0, duration: 0.12 }, 0.02)
    .fromTo('.pstage__dark', { opacity: 0 }, { opacity: 1, duration: 0.2 }, 0.12)
    .to(film, { p: 0.83, duration: 0.4 }, 0.38);
  words.forEach((w, i) => tl.fromTo(w, { xPercent: i % 2 ? 60 : -60, opacity: 0 }, { xPercent: 0, opacity: 1, duration: 0.2, ease: 'power2.out' }, 0.2 + i * 0.05));
  labels.forEach((l, i) => tl.fromTo(l, { opacity: 0, x: l.classList.contains('plabel--left') ? -30 : 30 }, { opacity: 1, x: 0, duration: 0.07, ease: 'power2.out' }, 0.38 + i * 0.075));
  tl.to(labels, { opacity: 0, duration: 0.05 }, 0.75)
    .to(film, { p: 1, duration: 0.14 }, 0.78)
    .to(words, { opacity: 0.0, duration: 0.1 }, 0.78)
    .fromTo('.pstage__buy', { autoAlpha: 0, y: 40 }, { autoAlpha: 1, y: 0, duration: 0.07, ease: 'power2.out' }, 0.88)
    .to({}, { duration: 0.05 }, 0.95);
}

/** Desktop: hover, focus or tap a name and it takes the screen (it also moves on by itself until you touch it). Phones: swipe. */
function setupLineup(root: HTMLElement) {
  const picks = [...root.querySelectorAll<HTMLElement>('.pick')];
  const list = root.querySelector('.plineup__list') as HTMLElement;
  const dots = [...root.querySelectorAll('.plineup__dots i')];
  let at = 0;
  let touched = reducedMotion;
  let visible = false;
  const go = (i: number) => {
    if (i === at) return;
    at = i;
    picks.forEach((p, k) => {
      p.classList.toggle('is-active', k === i);
      p.querySelector('[data-pick]')!.setAttribute('aria-pressed', String(k === i));
    });
    dots.forEach((d, k) => d.classList.toggle('on', k === i));
  };
  picks.forEach((p, i) => {
    const hit = () => ((touched = true), root.classList.add('is-touched'), go(i));
    const name = p.querySelector('[data-pick]')!;
    p.addEventListener('pointerenter', (e) => e.pointerType === 'mouse' && !phone() && hit());
    name.addEventListener('focus', () => !phone() && hit());
    name.addEventListener('click', () => {
      hit();
      if (phone()) p.querySelector<HTMLElement>('[data-add]')?.click();
    });
  });
  list.addEventListener('scroll', () => phone() && go(Math.min(picks.length - 1, Math.round(list.scrollLeft / Math.max(1, (list.scrollWidth - list.clientWidth) / Math.max(1, picks.length - 1))))), { passive: true });
  new IntersectionObserver(([e]) => (visible = e.isIntersecting), { threshold: 0.6 }).observe(root.querySelector('.plineup__pin')!);
  if (!reducedMotion) setInterval(() => !touched && visible && !phone() && !document.hidden && go((at + 1) % picks.length), 5000);
}

/** The builder's burger pops open for every extra you add. */
function setupBuilderBurger(seq: FrameSequence | null) {
  const canvas = document.querySelector<HTMLCanvasElement>('[data-reel="builder"]');
  const root = document.querySelector<HTMLElement>('.builder');
  if (!seq || !canvas || !root) return;
  const reel = new SequenceCanvas(canvas, seq, { fit: 'contain' });
  reel.draw(0, true);
  const film = { p: 0 };
  let tl: gsap.core.Timeline | null = null;
  root.addEventListener('builder:pick', (e) => {
    if (reducedMotion) return;
    const { name, added } = (e as CustomEvent<{ name: string; added: boolean }>).detail;
    tl?.kill();
    tl = gsap.timeline({ onUpdate: () => reel.draw(film.p) });
    if (film.p > 0.6) film.p = Math.max(0.16, 0.16 + (1 - film.p));
    tl.to(film, { p: 0.4, duration: 0.45, ease: 'power3.out' }).to(film, { p: 0.12, duration: 0.42, ease: 'power3.in' }, '+=0.25');
    tl.fromTo(canvas, { scaleY: 1, scaleX: 1 }, { scaleY: 0.93, scaleX: 1.04, duration: 0.08, yoyo: true, repeat: 1, transformOrigin: '50% 60%' });
    const pop = document.createElement('span');
    pop.className = `pbuild__pop${added ? '' : ' is-off'}`;
    pop.textContent = `${added ? '+' : '−'} ${name}`;
    canvas.parentElement!.appendChild(pop);
    gsap.timeline({ onComplete: () => pop.remove() })
      .fromTo(pop, { scale: 0.3, rotate: -14, opacity: 0, xPercent: -50 }, { scale: 1, rotate: gsap.utils.random(-7, 5), opacity: 1, xPercent: -50, duration: 0.4, ease: 'back.out(2.2)' })
      .to(pop, { y: added ? 130 : -90, scale: 0.5, opacity: 0, duration: 0.4, ease: 'power2.in' }, '+=0.35');
  });
}

function setupPhoneMenu() {
  const dlg = document.querySelector<HTMLDialogElement>('[data-pmenu]');
  const btn = document.querySelector<HTMLElement>('[data-pmenu-open]');
  if (!dlg || !btn) return;
  btn.addEventListener('click', () => (dlg.showModal(), btn.setAttribute('aria-expanded', 'true')));
  dlg.addEventListener('close', () => btn.setAttribute('aria-expanded', 'false'));
  // capture: the dialog has to be gone before the page scrolls to the section
  dlg.addEventListener('click', (e) => (e.target as HTMLElement).closest('a, [data-pmenu-close]') && dlg.close(), true);
}

