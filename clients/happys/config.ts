import type { ClientConfig } from '../../src/types';
import logo from './assets/logo.svg?raw';
import mascot from './assets/mascot.svg?raw';

/**
 * HAPPY'S · Shah Hussain Road, Gujrat, Pakistan
 * Research sources and the list of things to confirm with the owner: ./research.md
 * Open the site with ?review to highlight every field marked `verify`.
 */

// Happy's own food photos, cut from their Instagram posts (@happyspakistan)
const photos = import.meta.glob('./assets/photos/*.webp', { eager: true, query: '?url', import: 'default' }) as Record<string, string>;
const photo = (name: string) => photos[`./assets/photos/${name}.webp`];
// A looping video for every photo with the same name, made by scripts/item-videos
const videos = import.meta.glob('./assets/videos/*.mp4', { eager: true, query: '?url', import: 'default' }) as Record<string, string>;
const clips = Object.fromEntries(
  Object.entries(videos).map(([file, url]) => [photo(file.split('/').pop()!.replace('.mp4', '')), url]).filter(([p]) => p),
);
// The scroll film: a 3D model of Happy's Fillet coming apart, on a transparent background
const frames = (size: 'desktop' | 'mobile') =>
  Object.entries(import.meta.glob('./assets/sequence/*/*.webp', { eager: true, query: '?url', import: 'default' }) as Record<string, string>)
    .filter(([k]) => k.includes(`/${size}/`))
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([, v]) => v);
// Everything on this site is from Happy's own menu board (Instagram "MENU" highlight) and their posts.
const burgerGroups = ['sauce', 'better', 'meal'];

// Real orders: the Supabase project's URL and its *publishable* key (both are public; never put a secret key here).
// Empty = demo mode, where orders stay in the visitor's browser. Steps: docs/GO-LIVE.md
const live = {
  url: import.meta.env.VITE_SUPABASE_URL ?? '',
  key: import.meta.env.VITE_SUPABASE_KEY ?? '',
};

const config: ClientConfig = {
  slug: 'happys',
  name: 'Happy’s',
  theme: 'happy-pop',
  meta: {
    title: 'Happy’s · Burgers & Wraps · GTS Chowk, Gujrat',
    description: 'The sauciest, tastiest burgers and wraps in town. Fillet, Zinger, Grill and Patty burgers, Tortilla and Grill wraps. Near Bank Alfalah, GTS Chowk, Shah Hussain Road, Gujrat.',
  },
  logo: { svg: logo, alt: 'Happy’s' },
  mascot,
  currency: 'Rs',
  hashtags: ['Making you happy', '@HappysPakistan'],
  // no reviews section until real reviews are copied in (research.md)
  sections: ['hero', 'anatomy', 'menu', 'visit'],
  poster: {
    stills: ['zinger', 'grill', 'patty'],
    nav: [
      { label: 'Burgers', href: '#cat-burgers', cat: 'burgers' },
      { label: 'Deals', href: '#deals', cat: 'deals' },
      { label: 'Make it better', href: '#builder', cat: 'builder' },
      { label: 'Extras', href: '#extras', cat: 'extras' },
      { label: 'Visit', href: '#visit', cat: 'visit' },
    ],
  },
  copy: {
    shotLabel: '',
    viewPhoto: 'Take a closer look',
    cardTop: ['', ''],
    aka: '',
    showcaseSteps: ['The star', 'Inside', 'Stacked', 'Yours'],
    callTitle: 'Order via phone',
    ticketFoot: 'Making you happy :)',
  },
  clips,
  sequence: { desktop: frames('desktop'), mobile: frames('mobile'), heroShare: 0.16, cutout: true },

  hero: {
    eyebrow: 'GTS Chowk · Gujrat',
    headline: ['Making you happy', 'Burgers', '& wraps'],
    sub: 'The sauciest, tastiest burgers and wraps in town. Delivered door to door across Gujrat.',
    ctas: [
      { label: 'Order online', href: '#menu', style: 'solid' },
      { label: 'Make it better', href: '#builder', style: 'ghost' },
    ],
    burger: 'fillet',
    marquee: ['Choose your burger.', 'Choose a sauce.', 'Make it better.', 'Make it a meal.', 'Delivering door to door', 'Order via phone 053 353 1000'],
  },

  anatomy: {
    kicker: '',
    title: 'Saucy. Crispy. Happy.',
    sub: 'Our Fillet, layer by layer. Keep scrolling and it comes back together.',
    callouts: [
      { y: 0.14, side: 'right', title: 'Sesame bun', note: 'Fillet burger, Rs 620' },
      { y: 0.37, side: 'left', title: 'Crispy fillet', note: 'Bigger than the bun' },
      { y: 0.69, side: 'right', title: 'Choose a sauce', note: 'Atomic, Chipotle, Garlic, Carolina' },
      { y: 0.85, side: 'right', title: 'Make it better', note: 'Cheese, corn, jalapeno, olives' },
    ],
  },

  signatures: {
    kicker: '',
    navLabel: 'Favourites',
    title: 'Happy favourites.',
    ids: ['fillet', 'zinger', 'chicken-strips', 'burger-deal'],
  },

  menu: {
    kicker: '',
    title: 'The menu.',
    sub: 'Choose your burger, choose a sauce, make it better, make it a meal. Order for home delivery or takeaway and pay cash on delivery.',
    builder: {
      kicker: '',
      title: 'Make it better.',
      sub: 'Start with a Fillet, then choose a sauce, make it better and make it a meal, just like our menu board.',
      item: 'fillet',
    },
    // The option rows of their menu board, at board prices
    groups: [
      {
        id: 'sauce', name: 'Choose a sauce', min: 0, max: 4,
        options: [
          { id: 'atomic', name: 'Atomic', price: 50, max: 2 },
          { id: 'chipotle', name: 'Chipotle', price: 50, max: 2 },
          { id: 'garlic', name: 'Garlic', price: 50, max: 2 },
          { id: 'carolina', name: 'Carolina', price: 50, max: 2 },
        ],
      },
      {
        id: 'better', name: 'Make it better', min: 0, max: 5,
        options: [
          { id: 'corn', name: 'Corn', price: 50 },
          { id: 'jalapeno', name: 'Jalapeno', price: 50 },
          { id: 'pickled-cucumber', name: 'Pickled Cucumber', price: 50 },
          { id: 'extra-cheese', name: 'Extra Cheese', price: 50 },
          { id: 'black-olives', name: 'Black Olives', price: 50 },
        ],
      },
      {
        id: 'meal', name: 'Make it a meal', min: 0, max: 7,
        options: [
          { id: 'fries', name: 'Fries', price: 220 },
          { id: 'loaded-fries', name: 'Loaded Fries', price: 650 },
          { id: 'wings', name: 'Wings + Dip', price: 499 },
          { id: 'nuggets', name: 'Nuggets + Dip', price: 350 },
          { id: 'water', name: 'Water (300 ml)', price: 60, max: 4 },
          { id: 'drink', name: 'Add a Drink (500 ml)', price: 110, max: 4 },
          { id: 'fries-drinks', name: 'Add Fries & Drinks', price: 290 },
        ],
      },
    ],
    footnote: 'All prices in rupees.',
    // Exactly their Instagram "MENU" board: same sections, names and prices, nothing added
    categories: [
      {
        id: 'burgers',
        name: 'Choose your burger.',
        layout: 'cards',
        items: [
          { id: 'fillet', name: 'Fillet', price: 620, featured: true, groups: burgerGroups, photo: photo('fillet') },
          { id: 'zinger', name: 'Zinger', price: 600, featured: true, groups: burgerGroups, photo: photo('zinger') },
          { id: 'grill', name: 'Grill', price: 580, featured: true, groups: burgerGroups, photo: photo('grill') },
          { id: 'patty', name: 'Patty', price: 470, featured: true, groups: burgerGroups, photo: photo('patty') },
          { id: 'tortilla-wrap', name: 'Tortilla Wrap', price: 660, groups: burgerGroups, photo: photo('tortilla-wrap') },
          { id: 'grill-wrap', name: 'Grill Wrap', price: 640, groups: burgerGroups, photo: photo('grill-wrap') },
        ],
      },
      // from their Instagram posts (not on the menu board)
      {
        id: 'deals',
        name: 'New & deals.',
        layout: 'list',
        items: [
          { id: 'burger-deal', name: 'Delicious Burger Deal', desc: '1 Fillet Burger, 1 Zinger Burger, 1 Loaded Fries, 1.5 L Cold Drink', price: 1999, was: 2330, photo: photo('burger-deal'), tags: ['Deal'] },
          { id: 'chicken-strips', name: 'Chicken Strips', desc: 'Crispy on the outside, tender on the inside', price: 599, groups: ['sauce'], photo: photo('strips'), tags: ['New'] },
        ],
      },
      {
        id: 'sauces',
        name: 'Choose a sauce.',
        layout: 'list',
        items: [
          { id: 'atomic', name: 'Atomic', price: 50 },
          { id: 'chipotle', name: 'Chipotle', price: 50 },
          { id: 'garlic', name: 'Garlic', price: 50 },
          { id: 'carolina', name: 'Carolina', price: 50 },
        ],
      },
      {
        id: 'better',
        name: 'Make it better.',
        layout: 'list',
        items: [
          { id: 'corn', name: 'Corn', price: 50 },
          { id: 'jalapeno', name: 'Jalapeno', price: 50 },
          { id: 'pickled-cucumber', name: 'Pickled Cucumber', price: 50 },
          { id: 'extra-cheese', name: 'Extra Cheese', price: 50 },
          { id: 'black-olives', name: 'Black Olives', price: 50 },
        ],
      },
      {
        id: 'meal',
        name: 'Make it a meal.',
        layout: 'list',
        items: [
          { id: 'fries', name: 'Fries', price: 220 },
          { id: 'loaded-fries', name: 'Loaded Fries', price: 650, photo: photo('loaded-fries') },
          { id: 'wings', name: 'Wings + Dip', price: 499, photo: photo('wings') },
          { id: 'nuggets', name: 'Nuggets + Dip', price: 350 },
          { id: 'water', name: 'Water', desc: '300 ml', price: 60 },
          { id: 'drink', name: 'Add a Drink', desc: '500 ml', price: 110 },
          { id: 'fries-drinks', name: 'Add Fries & Drinks', price: 290, tags: ['Best'] },
        ],
      },
    ],
  },

  ordering: {
    mode: 'call',
    phone: '053 353 1000',
    tel: '+92533531000',
    note: 'Order via phone: 053 353 1000 or 0325 353 1000',
  },

  // Online ordering + admin (/admin/). Everything here is a starting point the owner edits in the admin.
  // backend 'demo' keeps orders in the browser for pitching; see docs/GO-LIVE.md for real orders.
  shop: {
    backend: live.url ? { kind: 'supabase', url: live.url, anonKey: live.key } : { kind: 'demo' },
    demoPin: '1234',
    store: {
      status: 'open',
      // the demo takes orders around the clock; real orders follow the opening hours below
      useHours: !!live.url,
      timezone: 'Asia/Karachi',
      orderTypes: { delivery: true, pickup: true },
      prepMins: 20,
      busyExtraMins: 15,
      // flat Rs 100 delivery, no minimum order; the area list still needs the owner's OK (Admin → Settings)
      zones: [
        { id: 'shah-hussain', name: 'Shah Hussain Road & GTS Chowk', fee: 100, minOrder: 0, etaMins: 15 },
        { id: 'railway-road', name: 'Railway Road & Sargodha Road', fee: 100, minOrder: 0, etaMins: 20 },
        { id: 'kutchery', name: 'Kutchery Chowk & Rehman Shaheed Road', fee: 100, minOrder: 0, etaMins: 20 },
        { id: 'model-town', name: 'Model Town', fee: 100, minOrder: 0, etaMins: 25 },
        { id: 'bhimber-road', name: 'Bhimber Road', fee: 100, minOrder: 0, etaMins: 25 },
        { id: 'jalalpur-road', name: 'Jalalpur Jattan Road', fee: 100, minOrder: 0, etaMins: 30 },
        { id: 'uog', name: 'University of Gujrat (Hafiz Hayat)', fee: 100, minOrder: 0, etaMins: 35 },
      ],
      freeDeliveryOver: 0,
      tax: { label: 'GST', rate: 0, inclusive: true },
      payments: {
        cod: true,
        // JazzCash / Easypaisa: switch on in Admin → Settings once the real account numbers are in
        wallet: false,
        // demo accounts: the owner puts the real numbers and QR codes in Admin → Settings
        accounts: [
          { id: 'jazzcash', provider: 'JazzCash', title: 'Happy’s', number: '0000 0000000' },
          { id: 'easypaisa', provider: 'Easypaisa', title: 'Happy’s', number: '0000 0000000' },
        ],
        walletTimeoutMins: 30,
      },
      // empty until the owner gives a WhatsApp number (no link is shown without one)
      whatsapp: '',
    },
    content: {
      upsell: ['fries-drinks', 'loaded-fries', 'nuggets'],
      announcement: 'Delivering door to door · Cash on delivery',
      banners: [
        { id: 'burger-deal', title: 'Delicious Burger Deal', sub: '1 Fillet, 1 Zinger, 1 Loaded Fries and a 1.5 L cold drink. Rs 1,999 instead of Rs 2,330.', image: photo('burger-deal'), itemId: 'burger-deal', cta: 'Get the deal', active: true },
        { id: 'strips', title: 'Introducing Chicken Strips', sub: 'Crispy on the outside, tender on the inside. Rs 599.', image: photo('strips'), itemId: 'chicken-strips', cta: 'Try the strips', active: true },
        { id: 'meal', title: 'Make it a meal', sub: 'Add fries & drinks to any burger for Rs 290.', image: photo('meal'), itemId: 'fries-drinks', cta: 'Add fries & drinks', active: true },
      ],
    },
    private: {
      blockedPhones: [],
      coupons: [],
      riders: ['Rider 1', 'Rider 2'],
    },
  },

  reviews: {
    kicker: '',
    title: 'Happy customers.',
    // add real Google reviews (first name + initial), then put 'reviews' back in `sections`
    items: [
    ],
  },

  visit: {
    kicker: '',
    title: 'Come get happy.',
    address: ['Near Bank Alfalah, GTS Chowk', 'Shah Hussain Road', 'Gujrat 50700'],
    mapQuery: 'Happy\'s, Shah Hussain Road, GTS Chowk, Gujrat',
    phones: [
      { label: 'Order via phone', display: '053 353 1000', tel: '+92533531000' },
      { label: 'Mobile', display: '0325 353 1000', tel: '+923253531000' },
    ],
    // from their Facebook page: 2:00 PM to 12:00 AM
    hours: [
      { day: 'Monday', open: '2:00 PM', close: '12:00 AM' },
      { day: 'Tuesday', open: '2:00 PM', close: '12:00 AM' },
      { day: 'Wednesday', open: '2:00 PM', close: '12:00 AM' },
      { day: 'Thursday', open: '2:00 PM', close: '12:00 AM' },
      { day: 'Friday', open: '2:00 PM', close: '12:00 AM' },
      { day: 'Saturday', open: '2:00 PM', close: '12:00 AM' },
      { day: 'Sunday', open: '2:00 PM', close: '12:00 AM' },
    ],
    services: ['Takeaway', 'Home delivery', 'Dine-in'],
  },

};

export default config;
