/** "Poster" layout: a client's page as full-bleed colour blocks with giant type (switched on with `layout: 'poster'`). */
import type { ClientConfig, MenuCategory, MenuItem } from '../types';
import type { ShopData } from '../shop/types';
import { esc, findItem, heat, money } from '../sections/render';
import { etaText, findCatalogItem, storeState } from '../shop/pricing';
import { localNow } from '../shop/pricing';

const phoneIcon = `<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M6.6 2.8 9 2.2c.6-.1 1.2.2 1.5.8l1.3 3c.2.5.1 1.1-.4 1.5L9.9 8.8a12 12 0 0 0 5.3 5.3l1.3-1.5c.4-.5 1-.6 1.5-.4l3 1.3c.6.3.9.9.8 1.5l-.6 2.4c-.2.8-.8 1.3-1.6 1.3C10.800 18.700 5.300 13.200 5.300 4.400c0-.8.5-1.400 1.300-1.600z"/></svg>`;
const inCart = (it: MenuItem) => `<span class="incart" data-incart="${it.id}" hidden></span>`;
const price = (cfg: ClientConfig, it: MenuItem) => `${money(cfg, it.price)}${it.was ? ` <s>${money(cfg, it.was)}</s>` : ''}`;
const add = (it: MenuItem, label = 'Add to order') =>
  it.soldOut ? '<span class="soldout">Sold out</span>' : `<button class="btn btn--solid" data-add="${it.id}" aria-label="Add ${esc(it.name)} to order">${label}</button>`;

/* ---------------- header, phone menu, and the bar that keeps the menu one tap away ---------------- */

const icon = (d: string) => `<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
const icons = {
  menu: icon('<path d="M4 11a8 6.500 0 0 1 16 0z"/><path d="M3 14.500h18"/><path d="M4.500 18h15a0 0 0 0 1 0 0 2.500 2.500 0 0 1-2.500 2.500H7A2.500 2.500 0 0 1 4.500 18z"/>'),
  deals: icon('<path d="M20.500 13.500 13.500 20.500a2 2 0 0 1-2.800 0L3.500 13.300V3.500h9.800l7.200 7.200a2 2 0 0 1 0 2.800z"/><circle cx="8" cy="8" r="1.200"/>'),
  build: icon('<path d="M12 5v14M5 12h14"/><circle cx="12" cy="12" r="9.500"/>'),
  call: icon('<path d="M6.500 3.500h3l1.500 4-2 1.500a12 12 0 0 0 6 6l1.500-2 4 1.500v3a2 2 0 0 1-2.200 2A17 17 0 0 1 4.500 5.700a2 2 0 0 1 2-2.200z"/>'),
  order: icon('<path d="M5 8h14l-1 12.500H6z"/><path d="M9 8V6.500a3 3 0 0 1 6 0V8"/>'),
};

const live = (shop: ShopData) => {
  const today = localNow(shop.store.timezone).date;
  return shop.content.banners.filter((b) => b.active && (!b.from || today >= b.from) && (!b.to || today <= b.to));
};

/** the menu's sections in page order; a category whose every item has a poster is shown as the poster wall */
function sections(cfg: ClientConfig, shop: ShopData | null) {
  const posters = shop ? live(shop) : [];
  const posted = new Set(posters.map((b) => b.itemId));
  const out = cfg.menu.categories.map((c) => ({ id: c.id, label: cfg.poster!.short?.[c.id] ?? c.name.replace(/\.$/, ''), cat: c as MenuCategory | null, wall: posters.length > 0 && c.layout === 'list' && c.items.every((i) => posted.has(i.id)) }));
  // posters without a category of their own still get a place, after the first section
  if (posters.length && !out.some((s) => s.wall)) out.splice(1, 0, { id: 'posters', label: 'Deals', cat: null, wall: true });
  // the short add-on lists (no photos) close the menu
  const plain = (s: (typeof out)[number]) => !s.wall && !s.cat!.items.some((i) => i.photo);
  return [...out.filter((s) => !plain(s)), ...out.filter(plain)];
}

const orderButton = (cls: string) =>
  `<button class="${cls}" type="button" data-open-cart data-order-btn aria-label="Your order"><span class="obtn__ico">${icons.order}<b data-order-count hidden></b></span><span data-order-label>Order</span></button>`;

export function header(cfg: ClientConfig, shop: ShopData | null) {
  const p = cfg.poster!;
  const secs = sections(cfg, shop);
  const link = (href: string, label: string) => `<a href="${esc(href)}" data-ptab="${esc(href.slice(1))}">${esc(label)}</a>`;
  const links = secs.map((s) => link(`#cat-${s.id}`, s.label)).join('') + p.nav.map((l) => link(l.href, l.label)).join('');
  const deals = secs.find((s) => s.wall);
  return `
  <header class="nav pnav" data-nav>
    <a class="nav__logo" href="#top" aria-label="${esc(cfg.name)} home">${cfg.logo.svg ?? `<img src="${cfg.logo.src}" alt="${esc(cfg.logo.alt)}">`}</a>
    <nav class="pnav__links" aria-label="Menu"><a class="pnav__menu" href="#menu">${icons.menu}Menu</a>${links}</nav>
    <a class="pnav__call" href="tel:${cfg.ordering.tel}" aria-label="Call ${esc(cfg.ordering.phone)}">${phoneIcon}</a>
    ${shop ? orderButton('pnav__order') : ''}
    <button class="pnav__burger" data-pmenu-open aria-label="Open menu" aria-expanded="false"><i></i><i></i></button>
  </header>
  <nav class="mtabs" aria-label="Menu sections"><div data-mtabs>${secs.map((s) => `<a href="#cat-${s.id}" data-ptab="cat-${s.id}">${esc(s.label)}</a>`).join('')}</div></nav>
  <dialog class="pmenu" data-pmenu aria-label="Menu">
    <button class="pmenu__close" data-pmenu-close aria-label="Close menu">✕</button>
    <nav>${links}</nav>
    <a class="btn btn--solid" href="tel:${cfg.ordering.tel}">Call ${esc(cfg.ordering.phone)}</a>
  </dialog>
  <nav class="dock" aria-label="Quick links">
    ${deals ? `<a href="#cat-${deals.id}">${icons.deals}<span>Deals</span></a>` : `<a href="#visit">${icons.deals}<span>Visit</span></a>`}
    <a href="#builder">${icons.build}<span>Build</span></a>
    <a class="dock__menu" href="#menu"><i>${icons.menu}</i><span>Menu</span></a>
    <a href="tel:${cfg.ordering.tel}">${icons.call}<span>Call</span></a>
    ${shop ? orderButton('dock__order') : ''}
  </nav>`;
}

/* ---------------- opening shot: hero and the burger coming apart, one pinned scene ---------------- */

export function stage(cfg: ClientConfig) {
  const h = cfg.hero;
  const a = cfg.anatomy;
  const it = findItem(cfg, h.burger);
  const [script, ...rest] = h.headline;
  const words = a.title.split(/\s+/).filter(Boolean);
  return `
  <section class="pstage" id="top" data-sec="top">
    <div class="pstage__pin">
      <div class="pstage__red" aria-hidden="true"></div>
      <div class="pstage__dark" aria-hidden="true"></div>
      <h1 class="pstage__title">
        <span class="pstage__script">${esc(script)}</span>
        ${rest.map((l) => `<span class="pstage__line"><span>${esc(l)}</span></span>`).join('')}
      </h1>
      <h2 class="pstage__words" aria-label="${esc(a.title)}">${words.map((w) => `<span aria-hidden="true">${esc(w)}</span>`).join('')}</h2>
      <div class="pstage__frame">
        <div class="pstage__shadow" aria-hidden="true"></div>
        ${cfg.sequence ? `<canvas data-reel="stage" role="img" aria-label="${esc(it?.name ?? cfg.name)}"></canvas>` : it?.photo ? `<img src="${it.photo}" alt="${esc(it.name)}">` : ''}
        <div class="pstage__labels" aria-hidden="true">
          ${a.callouts.map((c) => `<div class="plabel plabel--${c.side}" style="--y:${c.y}"><b>${esc(c.title)}</b><span>${esc(c.note)}</span></div>`).join('')}
        </div>
      </div>
      <div class="pstage__copy">
        <p>${esc(h.sub)}</p>
        <div class="pstage__ctas">${h.ctas.map((c) => `<a class="btn btn--${c.style ?? 'solid'}" href="${esc(c.href)}">${esc(c.label)}</a>`).join('')}</div>
      </div>
      ${it ? `<p class="pstage__star" aria-hidden="true">${esc(it.name)}<b>${money(cfg, it.price)}</b></p>` : ''}
      ${it ? `<div class="pstage__buy"><p class="pstage__name">${esc(it.name)}</p><p class="pstage__price">${price(cfg, it)}</p>${add(it)}</div>` : ''}
      <ul class="sr-only">${a.callouts.map((c) => `<li>${esc(c.title)}: ${esc(c.note)}</li>`).join('')}</ul>
    </div>
  </section>`;
}

/* ---------------- the menu: every item on one page, photo + name + price + add ---------------- */

function card(cfg: ClientConfig, it: MenuItem) {
  return `
    <article class="mcard${it.soldOut ? ' is-soldout' : ''}" data-id="${it.id}">
      <div class="mcard__media"><img src="${it.photo}" alt="" loading="lazy"${cfg.poster!.stills?.includes(it.id) ? ' data-still' : ''}></div>
      <div class="mcard__txt">
        <h4>${esc(it.name)}</h4>
        ${it.desc ? `<p>${esc(it.desc)}</p>` : ''}
        <span class="mcard__price">${price(cfg, it)}</span>${heat(it.heat)}
      </div>
      ${inCart(it)}
      ${it.soldOut ? '<span class="soldout">Sold out</span>' : `<button class="mcard__add" type="button" data-add="${it.id}" aria-label="Add ${esc(it.name)} to order">+</button>`}
    </article>`;
}

function row(cfg: ClientConfig, it: MenuItem) {
  return `
    <li class="brow${it.soldOut ? ' is-soldout' : ''}" data-id="${it.id}">
      <button type="button" ${it.soldOut ? 'disabled' : `data-add="${it.id}"`} aria-label="Add ${esc(it.name)} to order">
        <span class="brow__name">${esc(it.name)}${it.desc ? `<small>${esc(it.desc)}</small>` : ''}${inCart(it)}</span>
        <span class="brow__price">${it.soldOut ? 'Sold out' : price(cfg, it)}</span><i aria-hidden="true">+</i>
      </button>
    </li>`;
}

function wall(cfg: ClientConfig, shop: ShopData) {
  return `<div class="mwall">${live(shop)
    .map((b) => {
      const it = b.itemId ? findCatalogItem(shop.catalog, b.itemId) : undefined;
      return `
      <article class="poster${it?.soldOut ? ' is-soldout' : ''}" data-poster${it ? ` data-id="${it.id}"` : ''}>
        ${b.image ? `<div class="poster__media"><img src="${b.image}" alt="" loading="lazy"></div>` : ''}
        ${it ? `<p class="poster__price"><b>${money(cfg, it.price)}</b>${it.was ? `<s>${money(cfg, it.was)}</s>` : ''}</p>` : ''}
        <div class="poster__txt">
          <h4>${esc(b.title)}</h4>
          ${b.sub ? `<p>${esc(b.sub)}</p>` : ''}
          ${it ? (it.soldOut ? '<span class="soldout">Sold out</span>' : `<button class="btn btn--solid" data-open-item="${esc(b.itemId!)}">${esc(b.cta || 'Order now')}</button>`) : ''}
        </div>
      </article>`;
    })
    .join('')}</div>`;
}

export function menu(cfg: ClientConfig, builderHtml: string, shop: ShopData | null) {
  const secs = sections(cfg, shop);
  let chip = '';
  if (shop) {
    const s = storeState(shop.store);
    const eta = etaText(shop.store, 'delivery', shop.store.zones[0]?.id);
    chip = `<div class="shopbar">${
      s.open
        ? `<span class="openchip is-open"><i></i>Open now · ${shop.store.orderTypes.delivery ? `delivery in about ${eta}` : 'pickup only'}</span>`
        : `<span class="openchip"><i></i>Closed · ${esc(s.message)}</span>`
    }${shop.content.announcement ? `<p class="announce">${esc(shop.content.announcement)}</p>` : ''}</div>`;
  }
  const band = [...cfg.hero.marquee, ...cfg.hero.marquee].map((m) => `<span>${esc(m)}</span><i aria-hidden="true"></i>`).join('');
  return `
  <section class="pmenu-page" id="menu" data-sec="menu">
    <header class="mhead"><h2>${esc(cfg.menu.title)}</h2>${chip}</header>
    ${secs
      .map((s) => {
        if (s.wall) return `<div class="msec msec--wall" id="cat-${s.id}" data-sec="cat-${s.id}">${wall(cfg, shop!)}</div>`;
        const c = s.cat!;
        const pics = c.items.filter((i) => i.photo);
        const rows = c.items.filter((i) => !i.photo);
        return `
    <div class="msec${pics.length ? '' : ' msec--rows'}" id="cat-${c.id}" data-sec="cat-${c.id}">
      <h3>${esc(c.name)}</h3>
      <div class="mgrid">
        ${pics.map((it) => card(cfg, it)).join('')}
        ${rows.length ? `<ul class="mrows">${rows.map((it) => row(cfg, it)).join('')}</ul>` : ''}
      </div>
    </div>`;
      })
      .join('')}
    ${cfg.menu.footnote ? `<p class="footnote">${esc(cfg.menu.footnote)}</p>` : ''}
  </section>
  <div class="band pband" aria-hidden="true"><div class="band__track">${band}</div></div>
  ${builderHtml ? `<section class="pbuild" data-sec="builder">${builderHtml}</section>` : ''}`;
}

/* ---------------- visit + footer ---------------- */

export function visit(cfg: ClientConfig) {
  const v = cfg.visit;
  const same = v.hours.length === 7 && v.hours.every((h) => h.open === v.hours[0].open && h.close === v.hours[0].close);
  const q = encodeURIComponent(v.mapQuery);
  return `
  <section class="pvisit" id="visit" data-sec="visit">
    <div class="pvisit__info">
      <h2>${esc(v.title)}</h2>
      <address>${v.address.map(esc).join('<br>')}</address>
      ${
        same
          ? `<p class="pvisit__hours"><b>${esc(v.hours[0].open)} to ${esc(v.hours[0].close)}</b><span>Every day</span></p>`
          : `<table class="hours">${v.hours.map((h) => `<tr><th>${esc(h.day)}</th><td>${esc(h.open)} to ${esc(h.close)}</td></tr>`).join('')}</table>`
      }
      <div class="pvisit__phones">${v.phones.map((p) => `<a href="tel:${p.tel}"><small>${esc(p.label)}</small>${esc(p.display)}</a>`).join('')}</div>
      <p class="pvisit__serv">${v.services.map((s) => `<span>${esc(s)}</span>`).join('')}</p>
    </div>
    <div class="pvisit__map">
      ${
        v.mapQuery
          ? `<iframe title="Map to ${esc(cfg.name)}" loading="lazy" referrerpolicy="no-referrer-when-downgrade" src="https://www.google.com/maps?q=${q}&output=embed"></iframe>
      <a class="btn btn--solid" target="_blank" rel="noopener" href="https://www.google.com/maps/search/?api=1&query=${q}">Get directions</a>`
          : `<div class="pvisit__nomap">${cfg.mascot ?? ''}<p>Map goes here once the address is in</p></div>`
      }
    </div>
  </section>`;
}

export function footer(cfg: ClientConfig) {
  return `
  <footer class="footer pfoot">
    <p class="pfoot__tag">${esc(cfg.hashtags[0] ?? '')}</p>
    <p class="pfoot__word" aria-label="${esc(cfg.name)}">${esc(cfg.name)}</p>
    <p class="pfoot__small">${cfg.hashtags.slice(1).map(esc).join(' ')}</p>
  </footer>`;
}
