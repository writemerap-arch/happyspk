/** "Poster" layout: a client's page as full-bleed colour blocks with giant type (switched on with `layout: 'poster'`). */
import type { ClientConfig, MenuCategory, MenuItem } from '../types';
import type { ShopData } from '../shop/types';
import { esc, findItem, heat, money } from '../sections/render';
import { etaMins, findCatalogItem, storeState } from '../shop/pricing';
import { localNow } from '../shop/pricing';

const phoneIcon = `<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M6.6 2.8 9 2.2c.6-.1 1.2.2 1.5.8l1.3 3c.2.5.1 1.1-.4 1.5L9.9 8.8a12 12 0 0 0 5.3 5.3l1.3-1.5c.4-.5 1-.6 1.5-.4l3 1.3c.6.3.9.9.8 1.5l-.6 2.4c-.2.8-.8 1.3-1.6 1.3C10.800 18.700 5.300 13.200 5.300 4.400c0-.8.5-1.400 1.300-1.600z"/></svg>`;
const inCart = (it: MenuItem) => `<span class="incart" data-incart="${it.id}" hidden></span>`;
const price = (cfg: ClientConfig, it: MenuItem) => `${money(cfg, it.price)}${it.was ? ` <s>${money(cfg, it.was)}</s>` : ''}`;
const add = (it: MenuItem, label = 'Add to order') =>
  it.soldOut ? '<span class="soldout">Sold out</span>' : `<button class="btn btn--solid" data-add="${it.id}" aria-label="Add ${esc(it.name)} to order">${label}</button>`;

/* ---------------- header + phone menu ---------------- */

export function header(cfg: ClientConfig) {
  const p = cfg.poster!;
  const links = p.nav.map((l) => `<a href="${esc(l.href)}" data-tab="${esc(l.cat)}">${esc(l.label)}</a>`).join('');
  return `
  <header class="nav pnav" data-nav>
    <a class="nav__logo" href="#top" aria-label="${esc(cfg.name)} home">${cfg.logo.svg ?? `<img src="${cfg.logo.src}" alt="${esc(cfg.logo.alt)}">`}</a>
    <nav class="pnav__links" aria-label="Primary">${links}</nav>
    <a class="pnav__call" href="tel:${cfg.ordering.tel}" aria-label="Call ${esc(cfg.ordering.phone)}">${phoneIcon}<span>${esc(cfg.ordering.phone)}</span></a>
    <button class="pnav__burger" data-pmenu-open aria-label="Open menu" aria-expanded="false"><i></i><i></i></button>
  </header>
  <dialog class="pmenu" data-pmenu aria-label="Menu">
    <button class="pmenu__close" data-pmenu-close aria-label="Close menu">✕</button>
    <nav>${links}</nav>
    <a class="btn btn--solid" href="tel:${cfg.ordering.tel}">Call ${esc(cfg.ordering.phone)}</a>
  </dialog>`;
}

/* ---------------- opening shot: hero and the burger coming apart, one pinned scene ---------------- */

export function stage(cfg: ClientConfig) {
  const h = cfg.hero;
  const a = cfg.anatomy;
  const it = findItem(cfg, h.burger);
  const [script, ...rest] = h.headline;
  const words = a.title.split(/\s+/).filter(Boolean);
  return `
  <section class="pstage" id="top" data-cat="top">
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

/* ---------------- line-up: pick a burger, it fills the screen ---------------- */

function lineup(cfg: ClientConfig, c: MenuCategory, top: string) {
  return `
  <section class="plineup" id="cat-${c.id}" data-cat="${c.id}" data-lineup style="--n:${c.items.length}">
    <div class="plineup__pin">
      <header class="plineup__head"><h2>${esc(c.name)}</h2>${top}</header>
      <ul class="plineup__list">
        ${c.items
          .map(
            (it, i) => `
        <li class="pick${i ? '' : ' is-active'}${it.soldOut ? ' is-soldout' : ''}" data-id="${it.id}">
          <div class="pick__media">${it.photo ? `<img src="${it.photo}" alt="${esc(it.name)}"${i ? ' loading="lazy"' : ''}${cfg.poster!.stills?.includes(it.id) ? ' data-still' : ''}>` : ''}</div>
          <button class="pick__name" type="button" data-pick aria-pressed="${!i}">${esc(it.name)}</button>
          <div class="pick__buy">
            <span class="pick__price">${price(cfg, it)}</span>${heat(it.heat)}
            ${add(it)}${inCart(it)}
          </div>
        </li>`,
          )
          .join('')}
      </ul>
      <div class="plineup__dots" aria-hidden="true">${c.items.map((_, i) => `<i class="${i ? '' : 'on'}"></i>`).join('')}</div>
    </div>
  </section>`;
}

/* ---------------- deals: a wall of posters ---------------- */

const live = (shop: ShopData) => {
  const today = localNow(shop.store.timezone).date;
  return shop.content.banners.filter((b) => b.active && (!b.from || today >= b.from) && (!b.to || today <= b.to));
};

function deals(cfg: ClientConfig, shop: ShopData) {
  const list = live(shop);
  if (!list.length) return '';
  return `
  <section class="pdeals" id="deals" data-cat="deals">
    <div class="pdeals__grid" data-n="${Math.min(list.length, 3)}">
      ${list
        .map((b) => {
          const it = b.itemId ? findCatalogItem(shop.catalog, b.itemId) : undefined;
          return `
      <article class="poster" data-poster>
        ${b.image ? `<div class="poster__media"><img src="${b.image}" alt="" loading="lazy"></div>` : ''}
        ${it ? `<p class="poster__price"><b>${money(cfg, it.price)}</b>${it.was ? `<s>${money(cfg, it.was)}</s>` : ''}</p>` : ''}
        <div class="poster__txt">
          <h3>${esc(b.title)}</h3>
          ${b.sub ? `<p>${esc(b.sub)}</p>` : ''}
          ${it ? `<button class="btn btn--solid" data-open-item="${esc(b.itemId!)}">${esc(b.cta || 'Order now')}</button>` : ''}
        </div>
      </article>`;
        })
        .join('')}
    </div>
  </section>`;
}

/* ---------------- the board: everything else, like the menu board on their wall ---------------- */

function board(cfg: ClientConfig, cats: MenuCategory[]) {
  if (!cats.length) return '';
  const row = (it: MenuItem) => `
    <li class="brow${it.soldOut ? ' is-soldout' : ''}" data-id="${it.id}">
      <button type="button" ${it.soldOut ? 'disabled' : `data-add="${it.id}"`} aria-label="Add ${esc(it.name)} to order">
        <span class="brow__name">${esc(it.name)}${it.desc ? `<small>${esc(it.desc)}</small>` : ''}${inCart(it)}</span>
        <span class="brow__price">${it.soldOut ? 'Sold out' : price(cfg, it)}</span><i aria-hidden="true">+</i>
      </button>
    </li>`;
  const tile = (it: MenuItem) => `
    <article class="btile${it.soldOut ? ' is-soldout' : ''}" data-id="${it.id}">
      <div class="btile__media"><img src="${it.photo}" alt="${esc(it.name)}" loading="lazy"></div>
      <div class="btile__txt"><h4>${esc(it.name)}</h4><span>${price(cfg, it)}</span>${it.soldOut ? '<span class="soldout">Sold out</span>' : `<button class="add add--sm" data-add="${it.id}" aria-label="Add ${esc(it.name)} to order">+</button>`}${inCart(it)}</div>
    </article>`;
  return `
  <section class="pboard" id="extras">
    <div class="pboard__grid">
      ${cats
        .map((c) => {
          const pics = c.items.filter((i) => i.photo);
          const rows = c.items.filter((i) => !i.photo);
          return `
      <div class="bcol${pics.length ? ' bcol--wide' : ''}" id="cat-${c.id}" data-cat="extras">
        <h3>${esc(c.name)}</h3>
        ${pics.length ? `<div class="btiles">${pics.map(tile).join('')}</div>` : ''}
        ${rows.length ? `<ul>${rows.map(row).join('')}</ul>` : ''}
      </div>`;
        })
        .join('')}
    </div>
    ${cfg.menu.footnote ? `<p class="footnote">${esc(cfg.menu.footnote)}</p>` : ''}
  </section>`;
}

export function menu(cfg: ClientConfig, builderHtml: string, shop: ShopData | null) {
  const cards = cfg.menu.categories.filter((c) => c.layout === 'cards');
  // a list whose every item already has a poster would only repeat the wall above it
  const posted = new Set(shop ? live(shop).map((b) => b.itemId) : []);
  const lists = cfg.menu.categories.filter((c) => c.layout === 'list' && !c.items.every((i) => posted.has(i.id)));
  let chip = '';
  if (shop) {
    const s = storeState(shop.store);
    const eta = etaMins(shop.store, 'delivery', shop.store.zones[0]?.id);
    chip = `<div class="shopbar">${
      s.open
        ? `<span class="openchip is-open"><i></i>Open now · ${shop.store.orderTypes.delivery ? `delivery in about ${eta} to ${eta + 20} min` : 'pickup only'}</span>`
        : `<span class="openchip"><i></i>Closed · ${esc(s.message)}</span>`
    }${shop.content.announcement ? `<p class="announce">${esc(shop.content.announcement)}</p>` : ''}</div>`;
  }
  const band = [...cfg.hero.marquee, ...cfg.hero.marquee].map((m) => `<span>${esc(m)}</span><i aria-hidden="true"></i>`).join('');
  return `
  <div id="menu">
    <div class="band pband" aria-hidden="true"><div class="band__track">${band}</div></div>
    ${cards.map((c, i) => lineup(cfg, c, i ? '' : chip)).join('')}
    ${shop ? deals(cfg, shop) : ''}
    ${builderHtml ? `<section class="pbuild">${builderHtml}</section>` : ''}
    ${board(cfg, lists)}
  </div>`;
}

/* ---------------- visit + footer ---------------- */

export function visit(cfg: ClientConfig) {
  const v = cfg.visit;
  const same = v.hours.length === 7 && v.hours.every((h) => h.open === v.hours[0].open && h.close === v.hours[0].close);
  const q = encodeURIComponent(v.mapQuery);
  return `
  <section class="pvisit" id="visit" data-cat="visit">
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
      <iframe title="Map to ${esc(cfg.name)}" loading="lazy" referrerpolicy="no-referrer-when-downgrade" src="https://www.google.com/maps?q=${q}&output=embed"></iframe>
      <a class="btn btn--solid" target="_blank" rel="noopener" href="https://www.google.com/maps/search/?api=1&query=${q}">Get directions</a>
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
