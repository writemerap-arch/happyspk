import type { ClientConfig } from '../../src/types';
import logo from './assets/logo.svg?raw';
import mascot from './assets/mascot.svg?raw';

/**
 * HAPPY'S · Shah Hussain Road, Gujrat, Pakistan
 * Research sources and the list of things to confirm with the owner: ./research.md
 * Open the site with ?review to highlight every field marked `verify`.
 */

// Free Pexels photos (assets/stock/CREDITS.md) until the restaurant supplies their own
const stocks = import.meta.glob('./assets/stock/*.webp', { eager: true, query: '?url', import: 'default' }) as Record<string, string>;
const stock = (name: string) => stocks[`./assets/stock/${name}.webp`];
// Scroll video frames, made with: npm run frames -- happys <video.mp4>
const frames = (size: 'desktop' | 'mobile') =>
  Object.entries(import.meta.glob('./assets/sequence/*/*.webp', { eager: true, query: '?url', import: 'default' }) as Record<string, string>)
    .filter(([k]) => k.includes(`/${size}/`))
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([, v]) => v);

// Everything on this site is from Happy's own menu board (Instagram "MENU" highlight) and their posts.
const burgerGroups = ['sauce', 'better', 'meal'];

const config: ClientConfig = {
  slug: 'happys',
  name: 'Happy’s',
  theme: 'happy-pop',
  meta: {
    title: 'Happy’s · Burgers & Wraps · GTS Chowk, Gujrat',
    description: 'The sauciest, tastiest burgers and wraps in town. Fillet, Zinger, Grill and Jumbo Patty burgers, Tortilla and Grill wraps. Near Bank Alfalah, GTS Chowk, Shah Hussain Road, Gujrat.',
  },
  logo: { svg: logo, alt: 'Happy’s' },
  mascot,
  currency: 'Rs',
  hashtags: ['Making you happy', '@HappysPakistan'],
  // no reviews section until real reviews are copied in (research.md)
  sections: ['hero', 'anatomy', 'signatures', 'menu', 'visit'],
  copy: {
    shotLabel: '',
    viewPhoto: 'Take a closer look',
    cardTop: ['', ''],
    aka: '',
    showcaseSteps: ['The star', 'Inside', 'Stacked', 'Yours'],
    callTitle: 'Order via phone',
    ticketFoot: 'Making you happy :)',
  },
  sequence: {
    desktop: frames('desktop'),
    mobile: frames('mobile'),
    heroShare: 0.16,
  },

  hero: {
    eyebrow: 'GTS Chowk · Gujrat',
    headline: ['Making you happy', 'Burgers & wraps.'],
    sub: 'The sauciest, tastiest burgers and wraps in town. Delivered door to door across Gujrat.',
    ctas: [
      { label: 'Order online', href: '#menu', style: 'solid' },
      { label: 'Make it better', href: '#builder', style: 'ghost' },
    ],
    burger: 'happy-fillet',
    marquee: ['Choose your burger.', 'Choose a sauce.', 'Make it better.', 'Make it a meal.', 'Delivering door to door', 'Order via phone 053 353 1000'],
  },

  anatomy: {
    kicker: '',
    title: 'Saucy. Crispy. Happy.',
    sub: 'Every burger on a toasted sesame bun with our own sauces: Atomic, Chipotle, Garlic or Carolina.',
    callouts: [
      { y: 0.2, side: 'left', title: 'Sesame bun', note: 'Soft and toasted' },
      { y: 0.42, side: 'left', title: 'Golden all over', note: 'Holds up to the last bite' },
      { y: 0.6, side: 'left', title: 'Extra cheese', note: 'Make it better for Rs 50' },
      { y: 0.73, side: 'left', title: 'The chicken', note: 'Fillet, Zinger, Grill or Jumbo Patty' },
      { y: 0.86, side: 'left', title: 'Our sauces', note: 'Atomic, Chipotle, Garlic, Carolina' },
    ],
  },

  signatures: {
    kicker: 'Choose your burger',
    navLabel: 'Burgers',
    title: 'The Happy four.',
    ids: ['happy-fillet', 'happy-zinger', 'happy-grill', 'jumbo-patty'],
  },

  menu: {
    kicker: '',
    title: 'The menu.',
    sub: 'Choose your burger, choose a sauce, make it better, make it a meal. Order for home delivery or takeaway and pay cash on delivery.',
    builder: {
      kicker: '',
      title: 'Make it better.',
      sub: 'Start with a Happy Fillet, then choose a sauce, make it better and make it a meal, just like our menu board.',
      item: 'happy-fillet',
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
          { id: 'jalapeno', name: 'Jalapeño', price: 50 },
          { id: 'pickled-cucumber', name: 'Pickled cucumber', price: 50 },
          { id: 'extra-cheese', name: 'Extra cheese', price: 50 },
          { id: 'black-olives', name: 'Black olives', price: 50 },
        ],
      },
      {
        id: 'meal', name: 'Make it a meal', min: 0, max: 6,
        options: [
          { id: 'fries-drink', name: 'Add fries & drink', price: 290 },
          { id: 'fries', name: 'Fries', price: 220 },
          { id: 'loaded-fries', name: 'Loaded fries', price: 650 },
          { id: 'wings', name: 'Wings + dip', price: 499 },
          { id: 'nuggets', name: 'Nuggets + dip', price: 350 },
          { id: 'drink', name: 'Add a drink (500 ml)', price: 110, max: 4 },
          { id: 'water', name: 'Water (300 ml)', price: 60, max: 4 },
        ],
      },
      {
        id: 'drink', name: 'Add a drink', min: 0, max: 4,
        options: [
          { id: 'drink', name: 'Add a drink (500 ml)', price: 110, max: 4 },
          { id: 'water', name: 'Water (300 ml)', price: 60, max: 4 },
        ],
      },
    ],
    footnote: 'All prices in rupees.',
    categories: [
      {
        id: 'burgers',
        name: 'Choose your burger.',
        layout: 'cards',
        items: [
          {
            id: 'happy-fillet', name: 'Happy Fillet', alias: 'Half a pound of crunch', price: 620, featured: true, groups: burgerGroups,
            desc: 'A big crispy chicken fillet, coated in breadcrumbs and fried golden, on a soft bun with fresh iceberg and our sauces.',
            photo: stock('happy-fillet'), tags: ['Fillet'],
          },
          {
            id: 'happy-zinger', name: 'Happy Zinger', alias: 'Spicy and crispy', price: 600, featured: true, groups: burgerGroups,
            desc: 'Chicken thigh in a spiced crispy coat, on a soft bun with fresh iceberg and our sauces.',
            photo: stock('happy-zinger'), tags: ['Zinger'],
          },
          {
            id: 'happy-grill', name: 'Happy Grill', alias: 'For the grill lovers', price: 580, featured: true, groups: burgerGroups,
            desc: 'Marinated, grilled chicken fillets with onions, on a soft bun with fresh iceberg and our sauces.',
            photo: stock('happy-grill'), tags: ['Grill'],
          },
          {
            id: 'jumbo-patty', name: 'Jumbo Patty', alias: 'The big one', price: 470, featured: true, groups: burgerGroups,
            desc: 'A jumbo crispy chicken patty on a soft bun with fresh iceberg and our sauces.',
            photo: stock('jumbo-patty'), tags: ['Patty'],
          },
        ],
      },
      {
        id: 'wraps',
        name: 'Wraps.',
        layout: 'cards',
        items: [
          {
            id: 'tortilla-wrap', name: 'Tortilla Wrap', alias: 'Crispy, wrapped', price: 660, groups: burgerGroups,
            desc: 'Fried chicken strips with French fries, fresh iceberg and our sauces, wrapped up tight.',
            photo: stock('tortilla-wrap'), tags: ['Wrap'],
          },
          {
            id: 'grill-wrap', name: 'Grill Wrap', alias: 'The juiciest wrap', price: 640, groups: burgerGroups,
            desc: 'Grilled chicken with French fries, fresh iceberg and our sauces, wrapped up tight.',
            photo: stock('grill-wrap'), tags: ['Wrap'],
          },
        ],
      },
      {
        id: 'deals',
        name: 'Deals.',
        layout: 'list',
        items: [
          { id: 'burger-deal', name: 'Delicious Burger Deal', desc: '1 Fillet Burger, 1 Zinger Burger, 1 Loaded Fries and a 1.5 L cold drink', price: 1999, was: 2330, tags: ['Deal'] },
        ],
      },
      {
        id: 'sides',
        name: 'Make it a meal.',
        layout: 'list',
        items: [
          { id: 'fries', name: 'Fries', price: 220, groups: ['sauce', 'drink'] },
          { id: 'loaded-fries', name: 'Loaded Fries', price: 650, groups: ['sauce', 'drink'] },
          { id: 'wings', name: 'Wings + Dip', price: 499, groups: ['sauce', 'drink'] },
          { id: 'nuggets', name: 'Nuggets + Dip', price: 350, groups: ['sauce', 'drink'] },
          { id: 'chicken-strips', name: 'Chicken Strips', desc: 'Crispy on the outside, tender on the inside', price: 599, groups: ['sauce', 'drink'], photo: stock('chicken-strips'), tags: ['New'] },
        ],
      },
      {
        id: 'sauces',
        name: 'Choose a sauce.',
        layout: 'list',
        items: [
          { id: 'atomic-sauce', name: 'Atomic', price: 50 },
          { id: 'chipotle-sauce', name: 'Chipotle', price: 50 },
          { id: 'garlic-sauce', name: 'Garlic', price: 50 },
          { id: 'carolina-sauce', name: 'Carolina', price: 50 },
        ],
      },
      {
        id: 'drinks',
        name: 'Drinks.',
        layout: 'list',
        items: [
          { id: 'fries-drink', name: 'Fries & Drink', desc: 'Our best add-on', price: 290, tags: ['Best'] },
          { id: 'soft-drink', name: 'Cold Drink', desc: '500 ml · Pepsi, 7up or Mountain Dew', price: 110 },
          { id: 'water', name: 'Water', desc: '300 ml', price: 60 },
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
    backend: { kind: 'demo' },
    demoPin: '1234',
    store: {
      status: 'open',
      // the demo takes orders around the clock; switch on in Admin → Settings to follow the hours below
      useHours: false,
      timezone: 'Asia/Karachi',
      orderTypes: { delivery: true, pickup: true },
      prepMins: 20,
      busyExtraMins: 15,
      // areas, fees and minimums are placeholders: confirm with the owner (research.md)
      zones: [
        { id: 'shah-hussain', name: 'Shah Hussain Road & GTS Chowk', fee: 100, minOrder: 500, etaMins: 15 },
        { id: 'railway-road', name: 'Railway Road & Sargodha Road', fee: 120, minOrder: 600, etaMins: 20 },
        { id: 'kutchery', name: 'Kutchery Chowk & Rehman Shaheed Road', fee: 150, minOrder: 700, etaMins: 20 },
        { id: 'model-town', name: 'Model Town', fee: 150, minOrder: 700, etaMins: 25 },
        { id: 'bhimber-road', name: 'Bhimber Road', fee: 200, minOrder: 900, etaMins: 25 },
        { id: 'jalalpur-road', name: 'Jalalpur Jattan Road', fee: 200, minOrder: 1000, etaMins: 30 },
        { id: 'uog', name: 'University of Gujrat (Hafiz Hayat)', fee: 250, minOrder: 1000, etaMins: 35 },
      ],
      freeDeliveryOver: 3000,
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
      upsell: ['fries-drink', 'loaded-fries', 'nuggets'],
      announcement: 'Delivering door to door · Cash on delivery',
      banners: [
        { id: 'burger-deal', title: 'Delicious Burger Deal', sub: '1 Fillet, 1 Zinger, 1 Loaded Fries and a 1.5 L cold drink. Rs 1,999 instead of Rs 2,330.', image: stock('happy-zinger'), itemId: 'burger-deal', cta: 'Get the deal', active: true },
        { id: 'strips', title: 'Introducing Chicken Strips', sub: 'Crispy on the outside, tender on the inside. Rs 599.', image: stock('chicken-strips'), itemId: 'chicken-strips', cta: 'Try the strips', active: true },
        { id: 'meal', title: 'Make it a meal', sub: 'Add fries & drink to any burger for Rs 290.', image: stock('jumbo-patty'), itemId: 'fries-drink', cta: 'Add fries & drink', active: true },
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
