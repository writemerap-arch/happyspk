import type { ClientConfig } from '../../src/types';
import logo from './assets/logo.svg?raw';
import mascot from './assets/mascot.svg?raw';

/**
 * HAPPY'S · Shah Hussain Road, Gujrat, Pakistan
 * Research sources and the list of things to confirm with the owner: ./research.md
 * Open the site with ?review to highlight every field marked `verify`.
 */

// Stand-in stock photos (see assets/stock/CREDITS.md) until the restaurant supplies their own
const stocks = import.meta.glob('./assets/stock/*.webp', { eager: true, query: '?url', import: 'default' }) as Record<string, string>;
const stock = (name: string) => stocks[`./assets/stock/${name}.webp`];
// Scroll video frames, made with: npm run frames -- happys <video.mp4>
const frames = (size: 'desktop' | 'mobile') =>
  Object.entries(import.meta.glob('./assets/sequence/*/*.webp', { eager: true, query: '?url', import: 'default' }) as Record<string, string>)
    .filter(([k]) => k.includes(`/${size}/`))
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([, v]) => v);

const STAND_IN = 'Stand-in photo · Pexels';
const burgerGroups = ['sauce', 'better', 'meal'];

const config: ClientConfig = {
  slug: 'happys',
  name: 'Happy’s',
  theme: 'happy-pop',
  meta: {
    title: 'Happy’s · Burgers & Wraps · Gujrat',
    description: 'Crispy fillet, zinger and grilled chicken burgers, wraps, wings and loaded fries at Happy’s, Shah Hussain Road, near GTS Chowk, Gujrat.',
  },
  logo: { svg: logo, alt: 'Happy’s' },
  mascot,
  currency: 'PKR',
  hashtags: ['#StayHappy', '#HappysGujrat'],
  sections: ['hero', 'anatomy', 'signatures', 'menu', 'reviews', 'visit'],
  copy: {
    shotLabel: 'Nº',
    viewPhoto: 'Take a closer look',
    cardTop: ['Happy Nº', 'Fresh off the grill'],
    aka: '',
    showcaseSteps: ['The star', 'Inside', 'Stacked', 'Yours'],
    callTitle: 'Call Happy’s',
    ticketFoot: 'Stay happy :)',
  },
  sequence: {
    desktop: frames('desktop'),
    mobile: frames('mobile'),
    heroShare: 0.16,
    credit: 'Stand-in footage: Ron Lach / Pexels',
    verify: 'Stand-in stock clip (a beef burger). Film a Happy’s burger and rebuild the frames (see AI-VIDEO.md), then remove this credit',
  },

  hero: {
    eyebrow: 'Happy’s · GTS Chowk, Gujrat',
    headline: ['Bite in.', 'Get happy.'],
    sub: 'Crunchy fillet, zinger and grilled chicken burgers on buttered sesame buns, with fresh iceberg and our own sauces. Wraps, wings and loaded fries too.',
    ctas: [
      { label: 'Order online', href: '#menu', style: 'solid' },
      { label: 'Build your burger', href: '#builder', style: 'ghost' },
    ],
    burger: 'happy-zinger',
    marquee: ['Choose your burger', 'Choose a sauce', 'Make it better', 'Make it a meal', 'Atomic · Chipotle · Garlic Mayo', 'Delivery across Gujrat'],
  },

  anatomy: {
    kicker: 'What makes it happy',
    title: 'Built to make you smile',
    sub: 'Scroll to turn it. A buttered sesame bun, crisp iceberg and our sauces on every single burger.',
    callouts: [
      { y: 0.2, side: 'left', title: 'Sesame bun', note: 'Buttered and toasted' },
      { y: 0.42, side: 'left', title: 'Soft and golden', note: 'Holds up to the last bite' },
      { y: 0.6, side: 'left', title: 'Melted cheese', note: 'Draped on while it’s hot' },
      { y: 0.73, side: 'left', title: 'The patty', note: 'Crunchy outside, juicy inside' },
      { y: 0.86, side: 'left', title: 'Our sauces', note: 'Atomic, chipotle or garlic mayo' },
    ],
  },

  signatures: {
    kicker: 'The Happy four',
    navLabel: 'Burgers',
    title: 'Pick your happy',
    ids: ['happy-fillet', 'happy-zinger', 'happy-grill', 'jumbo-patty'],
  },

  menu: {
    kicker: 'The menu',
    title: 'Everything on the board',
    sub: 'Tap a burger to choose a sauce, make it better or make it a meal, then order for delivery or pickup. Cash on delivery, JazzCash or Easypaisa.',
    builder: {
      kicker: 'Like the board in store',
      title: 'Build your Happy’s',
      sub: 'Choose your burger, choose a sauce, make it better, make it a meal. Your ticket prints as you go.',
      item: 'happys-your-way',
      verify: 'Burger prices are from their listing. The "make it better" extras and their prices are placeholders: copy them from the menu board in store',
    },
    // Laid out like their in-store board: choose your burger → choose a sauce → make it better → make it a meal
    groups: [
      {
        id: 'burger', name: 'Choose your burger', min: 1, max: 1,
        // priced as the difference from the Jumbo Patty, so each total matches the menu price
        options: [
          { id: 'jumbo', name: 'Jumbo Patty', price: 0 },
          { id: 'grill', name: 'Happy Grill', price: 80 },
          { id: 'zinger', name: 'Happy Zinger', price: 104 },
          { id: 'fillet', name: 'Happy Fillet', price: 136 },
        ],
      },
      {
        id: 'sauce', name: 'Choose a sauce', hint: 'Extra dips · up to 3', min: 0, max: 3,
        options: [
          { id: 'atomic', name: 'Atomic sauce', price: 64, max: 3 },
          { id: 'chipotle', name: 'Chipotle sauce', price: 64, max: 3 },
          { id: 'garlic-mayo', name: 'Garlic mayo', price: 64, max: 3 },
        ],
      },
      {
        id: 'better', name: 'Make it better', min: 0, max: 4,
        options: [
          { id: 'cheese', name: 'Cheese slice', price: 80, max: 2 },
          { id: 'jalapenos', name: 'Jalapeños', price: 60, max: 1 },
          { id: 'extra-fillet', name: 'Extra chicken fillet', price: 300, max: 1 },
        ],
      },
      {
        id: 'meal', name: 'Make it a meal', hint: 'Optional · choose 1', min: 0, max: 1,
        options: [
          { id: 'fries-drink', name: 'Fries + 500 ml drink', price: 296 },
          { id: 'drink', name: '500 ml drink', price: 104 },
          { id: 'loaded', name: 'Loaded fries + 500 ml drink', price: 700 },
        ],
      },
      {
        id: 'dip', name: 'Add a dip', min: 0, max: 3,
        options: [
          { id: 'atomic', name: 'Atomic sauce', price: 64, max: 3 },
          { id: 'chipotle', name: 'Chipotle sauce', price: 64, max: 3 },
          { id: 'garlic-mayo', name: 'Garlic mayo', price: 64, max: 3 },
        ],
      },
      {
        id: 'drink', name: 'Add a drink', min: 0, max: 4,
        options: [
          { id: 'pepsi', name: 'Pepsi 500 ml', price: 104, max: 4 },
          { id: '7up', name: '7up 500 ml', price: 104, max: 4 },
          { id: 'dew', name: 'Mountain Dew 500 ml', price: 104, max: 4 },
        ],
      },
    ],
    footnote: 'Prices in PKR. Prices and availability may change. Please confirm with the restaurant.',
    categories: [
      {
        id: 'burgers',
        name: 'Happy Burgers',
        blurb: 'Buttered bun, fresh iceberg, our sauces',
        layout: 'cards',
        items: [
          {
            id: 'happy-fillet', name: 'Happy Fillet', alias: 'Half a pound of crunch', price: 632, featured: true, heat: 0, groups: burgerGroups,
            desc: 'Half a pound of chicken, coated in egg, milk and breadcrumbs, fried golden, on a buttered bun with fresh iceberg and our sauces.',
            photo: stock('happy-fillet'), photoCredit: STAND_IN, tags: ['Best seller', 'Crispy'],
            verify: 'Description from their listing. Photo is a stock stand-in: replace with theirs',
          },
          {
            id: 'happy-zinger', name: 'Happy Zinger', alias: 'Spiced and shattering', price: 600, featured: true, heat: 1, groups: burgerGroups,
            desc: '180–200 g of chicken thigh in a flour coat with continental spices, on a buttered bun with fresh iceberg and our sauces.',
            photo: stock('happy-zinger'), photoCredit: STAND_IN, tags: ['Zinger', 'Spicy'],
            verify: 'Description from their listing. Photo is a stock stand-in: replace with theirs',
          },
          {
            id: 'happy-grill', name: 'Happy Grill', alias: 'For the grill lovers', price: 576, featured: true, heat: 0, groups: burgerGroups,
            desc: 'Half a pound of marinated, grilled chicken fillets with onions, on a buttered bun with fresh iceberg and our sauces.',
            photo: stock('happy-grill'), photoCredit: STAND_IN, tags: ['Grilled'],
            verify: 'Description from their listing. Photo is a stock stand-in (not chicken): replace with theirs',
          },
          {
            id: 'jumbo-patty', name: 'Jumbo Patty', alias: 'Five whole inches', price: 496, featured: true, heat: 0, groups: burgerGroups,
            desc: 'A jumbo 5-inch chicken patty on a buttered bun with fresh iceberg and our sauces.',
            photo: stock('jumbo-patty'), photoCredit: STAND_IN, tags: ['Value'],
            verify: 'Description from their listing. Photo is a stock stand-in: replace with theirs',
          },
          {
            id: 'happys-your-way', name: 'Happy’s Your Way', alias: 'Straight off the board', price: 496, heat: 0, groups: ['burger', 'sauce', 'better', 'meal'],
            desc: 'Choose your burger, choose a sauce, make it better and make it a meal, just like the board in store.',
            photo: stock('happys-your-way'), photoCredit: STAND_IN, tags: ['Build your own'],
            verify: 'A build-your-own entry made from their menu board. Confirm they take orders this way',
          },
        ],
      },
      {
        id: 'wraps',
        name: 'Happy Wraps',
        blurb: 'Wrapped in Turkish bread',
        layout: 'list',
        items: [
          { id: 'happy-tortilla-wrap', name: 'Happy Tortilla Wrap', desc: 'Fried chicken strips, French fries, fresh iceberg and our sauces', price: 648, groups: ['dip', 'drink'] },
          { id: 'happy-grill-wrap', name: 'Happy Grill Wrap', desc: 'About half a pound of grilled chicken, French fries, fresh iceberg and our sauces', price: 632, groups: ['dip', 'drink'] },
        ],
      },
      {
        id: 'chicken',
        name: 'Strips, wings & nuggets',
        layout: 'list',
        items: [
          { id: 'chicken-strips', name: 'Chicken Strips', desc: '4 strips with fries and a sauce dip', price: 600, groups: ['dip', 'drink'] },
          { id: 'wings', name: 'Wings + Dip', desc: 'Battered and fried, with a dip', price: 504, groups: ['dip', 'drink'], heat: 1 },
          { id: 'nuggets', name: 'Nuggets + Dip', desc: 'With a dip', price: 408, groups: ['dip', 'drink'] },
        ],
      },
      {
        id: 'fries',
        name: 'Happy Fries',
        blurb: '9 mm cut',
        layout: 'list',
        items: [
          { id: 'fries', name: 'Fries', desc: '9 mm French fries', price: 240, groups: ['dip', 'drink'] },
          { id: 'fries-drink-combo', name: 'Fries & Drink Combo', desc: 'Fries with a 500 ml drink', price: 296, groups: ['dip'] },
          { id: 'loaded-fries', name: 'Loaded Fries', desc: 'Fries piled with toppings and sauce', price: 648, groups: ['dip', 'drink'], tags: ['Loaded'] },
        ],
      },
      {
        id: 'sauces',
        name: 'Happy Sauces',
        blurb: 'In a dip',
        layout: 'list',
        items: [
          { id: 'atomic-sauce', name: 'Atomic Sauce Dip', price: 64, heat: 2 },
          { id: 'chipotle-sauce', name: 'Chipotle Sauce Dip', price: 64, heat: 1 },
          { id: 'garlic-mayo-sauce', name: 'Garlic Mayo Dip', price: 64 },
        ],
      },
      {
        id: 'drinks',
        name: 'Drinks',
        blurb: '500 ml',
        layout: 'list',
        items: [
          { id: 'pepsi', name: 'Pepsi', price: 104 },
          { id: '7up', name: '7up', price: 104 },
          { id: 'mountain-dew', name: 'Mountain Dew', price: 104 },
        ],
      },
    ],
  },

  ordering: {
    mode: 'call',
    phone: '053-3531000',
    tel: '+92533531000',
    note: 'Takeaway and delivery orders by phone',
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
        wallet: true,
        // demo accounts: the owner puts the real numbers and QR codes in Admin → Settings
        accounts: [
          { id: 'jazzcash', provider: 'JazzCash', title: 'Happy’s (demo)', number: '0000 0000000' },
          { id: 'easypaisa', provider: 'Easypaisa', title: 'Happy’s (demo)', number: '0000 0000000' },
        ],
        walletTimeoutMins: 30,
      },
      // empty until the owner gives a WhatsApp number (no link is shown without one)
      whatsapp: '',
    },
    content: {
      upsell: ['fries', 'pepsi', 'nuggets'],
      announcement: 'Cash on delivery across Gujrat · JazzCash and Easypaisa accepted',
      banners: [
        { id: 'fillet', title: 'Happy Fillet', sub: 'Half a pound of golden, crunchy chicken. Our best seller.', image: stock('happy-fillet'), itemId: 'happy-fillet', cta: 'Get happy', active: true },
        { id: 'build', title: 'Build your Happy’s', sub: 'Choose your burger, choose a sauce, make it better, make it a meal.', image: stock('happys-your-way'), itemId: 'happys-your-way', cta: 'Start building', active: true },
        { id: 'meal', title: 'Make it a meal', sub: 'Fries and a 500 ml drink with any burger for PKR 296.', image: stock('happy-zinger'), itemId: 'happy-zinger', cta: 'Order a meal', active: true },
      ],
    },
    private: {
      blockedPhones: [],
      coupons: [{ code: 'HAPPY10', kind: 'percent', value: 10, minSubtotal: 1500, cap: 300, active: true, maxUses: 0, used: 0 }],
      riders: ['Rider 1', 'Rider 2'],
    },
  },

  reviews: {
    kicker: 'Happy customers',
    title: '4.2 stars from 1,650+ reviews',
    // placeholders written to show the layout: swap in real Google reviews (first name + initial)
    items: [
      { quote: 'The Happy Fillet is massive and stays crunchy to the last bite.', author: 'Sample review' },
      { quote: 'Atomic sauce is the real deal. Get it on everything.', author: 'Sample review' },
      { quote: 'Our go-to late-night spot near GTS Chowk.', author: 'Sample review' },
      { quote: 'Grill wrap is juicy and filling for the price.', author: 'Sample review' },
    ],
  },

  visit: {
    kicker: 'Find us',
    title: 'Come get happy',
    address: ['Chowk, near Bank Alfalah GTS', 'Shah Hussain Road, GT Road', 'Gujrat, Punjab'],
    mapQuery: 'Happy\'s, Shah Hussain Road, GTS Chowk, Gujrat',
    phones: [
      { label: 'Orders & delivery', display: '053-3531000', tel: '+92533531000', verify: 'From an online search summary; confirm the number with the owner' },
    ],
    hours: [
      { day: 'Monday', open: '1:00 PM', close: '1:00 AM' },
      { day: 'Tuesday', open: '1:00 PM', close: '1:00 AM' },
      { day: 'Wednesday', open: '1:00 PM', close: '1:00 AM' },
      { day: 'Thursday', open: '1:00 PM', close: '1:00 AM' },
      { day: 'Friday', open: '1:00 PM', close: '1:00 AM' },
      { day: 'Saturday', open: '1:00 PM', close: '1:00 AM' },
      { day: 'Sunday', open: '1:00 PM', close: '1:00 AM' },
    ],
    services: ['Dine-in', 'Takeaway', 'Delivery', 'Halal', 'Late night', 'Family friendly'],
  },

  demo: {
    by: 'Your Studio',
    contact: 'mailto:hello@yourstudio.com',
    note: 'Concept website made for Happy’s. This is not the official site.',
  },
};

export default config;
