/**
 * Menu item videos. The config pairs a photo with a clip (`clips: { [photoUrl]: videoUrl }`), and every
 * place that shows that photo big (cards, favourites, banners, list rows, item sheet, close-up) plays the clip instead.
 * Swap an item's photo in the admin and the clip steps aside, so photo and video never disagree.
 */
const PLACES = '.card__media img, .pick__media img:not([data-still]), .poster__media img, .btile__media img, .evidence__shot img, .deal > img, .sheet__media img, .inspect__stage img, img.builder__photo, img.row__img';

export function setupClips(clips: Record<string, string> | undefined) {
  const saveData = (navigator as { connection?: { saveData?: boolean } }).connection?.saveData;
  if (!clips || saveData || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const byUrl = new Map(Object.entries(clips).map(([photo, video]) => [new URL(photo, location.href).href, video]));

  const seen = new IntersectionObserver(
    (entries) => {
      for (const e of entries) {
        const v = e.target as HTMLVideoElement;
        if (!v.isConnected) seen.unobserve(v);
        else if (e.isIntersecting) {
          if (!v.src) v.src = v.dataset.src!;
          v.play().catch(() => {}); // blocked (e.g. low power mode): the poster stays
        } else v.pause();
      }
    },
    { rootMargin: '80px' },
  );

  const make = (img: HTMLImageElement, src: string) => {
    const v = document.createElement('video');
    v.muted = v.loop = v.playsInline = true;
    v.setAttribute('muted', '');
    v.setAttribute('playsinline', '');
    v.preload = 'none';
    v.poster = img.src;
    v.dataset.src = src;
    v.className = img.className;
    v.disablePictureInPicture = true;
    if (img.alt) (v.setAttribute('role', 'img'), v.setAttribute('aria-label', img.alt));
    else v.setAttribute('aria-hidden', 'true');
    return v;
  };

  const swap = (img: HTMLImageElement) => {
    const viewer = img.hasAttribute('data-view-img');
    if (viewer) img.parentElement!.querySelector('video')?.remove();
    const src = img.getAttribute('src') ? byUrl.get(img.src) : undefined;
    if (!src) return;
    const v = make(img, src);
    if (viewer) img.after(v); // the close-up reuses one <img>, so the clip lies on top of it
    else {
      v.addEventListener('error', () => { img.dataset.clipFailed = '1'; if (v.isConnected) v.replaceWith(img); }, { once: true });
      img.replaceWith(v);
    }
    seen.observe(v);
  };

  const scan = (root: ParentNode) => root.querySelectorAll<HTMLImageElement>(PLACES).forEach(swap);
  scan(document);
  new MutationObserver((list) => {
    for (const m of list) {
      if (m.type === 'attributes') {
        if ((m.target as HTMLElement).matches('[data-view-img]')) swap(m.target as HTMLImageElement);
      } else if ([...m.addedNodes].some((n) => n instanceof HTMLElement && n.tagName !== 'VIDEO')) {
        const root = m.target as HTMLElement;
        root.querySelectorAll<HTMLImageElement>(PLACES).forEach((i) => i.hasAttribute('data-view-img') || i.dataset.clipFailed || swap(i));
      }
    }
  }).observe(document.body, { subtree: true, childList: true, attributes: true, attributeFilter: ['src'] });
}
