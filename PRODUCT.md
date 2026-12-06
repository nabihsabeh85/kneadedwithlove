# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Local families in and around West Boca Raton, Florida. They pre-order sourdough for their own table, often weekly, and want bread without preservatives or dough conditioners. They find the bakery through friends, Instagram, Facebook, Google reviews and Google Ads, usually on a phone. Their job on the site: see what is on the menu, pick items and a pickup date, and place the order in one sitting.

Secondary buyers order cookies and cakepops for parties and gifts. They use the same order flow.

## Product Purpose

Kneaded with Love is a one-person cottage bakery run by Veronica from her home kitchen. The site at kneadedwithlove.com takes pre-orders for local pickup. Success is a completed order that lands in the Orders sheet and the hello@kneadedwithlove.com inbox, and a customer who knows their pickup date and how to pay.

## Positioning

Three things a nearby bakery cannot copy:

- Veronica herself. A wife, a mom of three and a teacher, baking by hand in small batches in the kitchen where she started baking for her own family.
- Four ingredients. Organic flour, water, kosher salt and a live starter. No preservatives, conditioners or fillers.
- Flavors supermarkets do not carry: Za'atar, Olive & Feta, Everything Bagel, Chocolate Chip and Nutella loaves, plus sourdough cookies.

## Operating Context

- Pre-order only. Pickup in West Boca Raton. The exact address goes out after the order is confirmed.
- Pickup dates are at least 2 days out, ordered before 12pm Eastern, within a 4-week horizon. Veronica blocks or opens dates on the Availability tab of the Orders Google Sheet.
- Orders post to a Google Apps Script web app (scripts/google-apps/OrderIntake.gs) that writes a sheet row and emails the bakery and the customer. FormSubmit.co is the fallback when VITE_ORDER_INTAKE_URL is unset. In that case the site must not claim a confirmation email was sent.
- Payment: Zelle to (917) 671-7674, Venmo to @veronica-sabeh, or pay at pickup. Customers pay after the order is confirmed.
- Customer contact for questions and failed orders: text or call (561) 750-0896.
- Order status is worked in the sheet: New, Confirmed, Paid, Ready, Picked up, Cancelled.

## Capabilities and Constraints

- Single-page React 19, Vite 6, Tailwind CSS 4 and TypeScript site. Static build on GitHub Pages via GitHub Actions on every push to main. Cloudflare DNS, gray cloud only.
- Menu (src/data/menu.ts): 6 loaves at $12 to $18, 2 sourdough cookies at 4 for $10, 4 cakepop flavors at a dozen for $30.
- Prices, lead-time rules and payment labels are duplicated in OrderIntake.gs CONFIG. Any change to them must update both sides.
- Florida cottage food rules: the notice "Made in a cottage food operation that is not subject to Florida's food safety regulations." must stay visible. No shipping.
- Google Ads tag AW-18434421182 is in index.html.

## Brand Commitments

- Name: Kneaded with Love. Tagline: "Homemade sourdough & baked goods." Logo at public/images/logo.png. The site palette derives from the logo.
- Voice: first person from Veronica. Warm, plain and family-centered ("I'd love to bake for your family too").
- Health claims (easier digestion, gentler on blood sugar, better nutrient absorption) stay as part of Veronica's story in the current Hero and About wording. Future work adds no new health claims and does not promote these into headlines or feature callouts.
- Social: Instagram @kneadedwithlovefl, Facebook profile linked in src/constants.ts.

### Design work is refinement only (binding, set by the owner on 2026-12-05)

The owner wants the existing design refined, not replaced. Every design task, audit, critique or polish pass works inside these limits:

- Logo: keep public/images/logo.png as is, including its colors and proportions. Do not recolor, crop, stretch or redraw it.
- Theme and palette: keep the colors in the @theme block of src/index.css (soft blue #9aabd5, deep blue #293a73, lavender #79518f, light lavender #ebe4f4, cream #fffaf5, warm gray #4d4a4b) and the watercolor background. Contrast fixes use darker or lighter steps of these same hues, never new hues.
- Typography: keep Cormorant Garamond for display, Nunito for body and Great Vibes for script accents. Size, weight, spacing and line-height may be tuned. Families may not change.
- Visual direction: keep the soft, warm, handmade feel. No redesign, no new visual world, no replacement layouts.
- Content: keep all copy, photos, menu items, prices, reviews and section order unless the owner approves a specific change.
- Functionality and business logic: keep the order form, pickup calendar, pickup rules, payment options, order intake and the Google Apps Script contract unchanged.
- Process: audits and critiques report findings first. No change ships until the owner approves the specific recommendations.

## Evidence on Hand

- Product photos for every menu item in public/images, plus veronica.jpg (Veronica holding a loaf in her kitchen).
- Four 5-star Google reviews in src/data/testimonials.ts, linked to the Google Business Profile. Only real Google reviews go in that list, with the reviewer's name and stars as Google shows them.
- No press, awards, certifications, customer counts or nutrition testing exist. Future work must not invent them.

## Product Principles

- The order has to be easy on a phone. Menu, date and payment in one pass, with no surprise about pickup or payment.
- Veronica is the brand. Copy and imagery keep her and her kitchen in view.
- Say only what is true: real reviews, real ingredients, real prices, no claimed emails that were not sent.
- Small batch is a feature. Lead time and limited dates are stated plainly, not hidden.
