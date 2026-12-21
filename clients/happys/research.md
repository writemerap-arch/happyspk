# Happy's: research notes

Gathered from public listings, December 2026. **Confirm the items under "Ask the owner" before showing the demo.**
Open the site with `?review` at the end of the URL to see every guessed field outlined in red.

## Brand (from their shop sign, Google photos and posters)

| | |
|---|---|
| Name | Happy's (Google also shows "happys") |
| Logo | Pink/magenta burger with a small yellow crown, a white bold italic "HAPPY'S" wordmark, a yellow smile swoosh underneath. `assets/logo.svg` is a **vector recreation** (the wordmark text uses `currentColor`, so it's white on the dark site and dark in the admin). Ask for the original file. |
| Mascot / badge | The burger icon on its own → `assets/mascot.svg` |
| Navy (background) | `#0a1029`, from the night-lit shop sign |
| Yellow (primary: buttons, prices) | `#ffc414`, the smile and crown |
| Hot pink (accent: stamps, band, footer) | `#ec1c7c`, the burger icon |
| Fonts | Wordmark: a heavy italic geometric sans, matched with **Montserrat Black Italic**. Posters ("NOW OPENING GUJRAT"): tall condensed sans, matched with **Anton**. Both free Google fonts, self-hosted via @fontsource. |
| Theme | `happy-pop` in `src/themes/index.ts` (+ `[data-theme='happy-pop']` rules at the end of `src/styles.css`) |
| In-store menu board | "Choose your burger → Choose a sauce → Make it better → Make it a meal" (seen in a Google photo, items unreadable). The site only offers items from their listing: sauce dips, fries/combo/loaded fries, sides and drinks, at menu prices. |

## Menu (Snabb listing, PKR)

Happy Burgers: Happy Fillet 632 · Happy Zinger 600 · Happy Grill 576 · Jumbo Patty 496
Chicken Strips (4 with fries and dip) 600
Wraps: Happy Tortilla Wrap 648 · Happy Grill Wrap 632
Fries: Fries 240 · Fries & Drink Combo 296 · Loaded Fries 648
Wings + Dip 504 · Nuggets + Dip 408
Sauce dips: Atomic, Chipotle, Garlic Mayo 64 each
Drinks (500 ml): Pepsi, 7up, Mountain Dew 104 each

Foodpanda shows higher prices (e.g. Happy Fillet 790, Happy Zinger 750, Happy Grill 720, Jumbo Patty 620, with a 5% discount). Those include the app's markup, so the site uses the Snabb prices. **Confirm the in-store prices.**

Only these items are on the site. Descriptions are reworded from the listing. Facebook, Instagram and TikTok pages could not be read automatically, so nothing was taken from them.

## Location, contact, hours

- Chowk, near Bank Alfalah GTS, Shah Hussain Road, Gujrat (by GT Road, Sargodha Road and Railway Road). Coordinates about 32.5696, 74.0725.
- Google: 4.2 stars, 1,652 reviews, PKR 1,000–2,000 per person, "Opens 1 PM", busiest around 5 PM to 12 AM.
- Phone **053-3531000** came from a search summary only. Not verified.
- Closing time is a guess (1:00 AM every day).

## Ask the owner

1. Phone and WhatsApp numbers. With WhatsApp, set `ordering.mode: 'whatsapp'` and `shop.store.whatsapp`.
2. Exact opening hours for each day.
3. The "Make it better" extras and "Make it a meal" deals on their board. They are not on the site until we have the items and prices.
4. Current in-store prices.
5. Original logo file and their own food photos. The burger photos are free Pexels chicken-burger photos (`assets/stock/CREDITS.md`), shown without a stand-in label.
6. A short video of one of their burgers for the scroll animation (the current clip is a free Pexels burger clip, shown without a credit; see AI-VIDEO.md).
7. Delivery areas, fees and minimum order (placeholders in `shop.store.zones`), wallet numbers, rider names, promo code (`HAPPY10` is a placeholder).
8. Real reviews to quote. The reviews section is switched off until some are added.
9. Instagram / Facebook / TikTok handles and hashtags (`#StayHappy` and `#HappysGujrat` are placeholders). A Facebook page "HappysPakistan" exists but wasn't confirmed as theirs.

## Sources

- Snabb listing (menu, prices, address, coordinates): https://snabb.pk/gujrat/shah-hussain/happy-s
- Foodpanda listing (prices; the page blocks automated reading): https://www.foodpanda.pk/restaurant/hyoj/happys-hyoj
- Google Search panel for "happys" (rating, reviews, opening time, photos of the sign and menu board), from the owner's screenshot

## Client-ready polish (design review)

Removed for the pitch: stand-in photo labels, the video credit, the "Concept demo" ribbon and footer credit, review outlines,
numbering tags, the always-on "open" dot, scroll cues, the "confirm with the restaurant" footnote and every en/em dash.
JazzCash and Easypaisa are switched off until the real account numbers are in (Admin → Settings turns them on).
