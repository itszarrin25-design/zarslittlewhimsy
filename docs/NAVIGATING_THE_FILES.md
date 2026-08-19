# How to Navigate the Files

You should run the shop from **The Whimsy Workshop**, not by editing code every day.

## Customer pages

| Folder | Page |
|---|---|
| `app/page.tsx` | Home |
| `app/shop/` | Shop + product pages |
| `app/custom/` | Custom Creations |
| `app/basket/` | Basket |
| `app/checkout/` | Checkout |
| `app/track/` | Guest tracking |
| `app/account/` | Customer account, orders, messages |
| `app/about/` | About |
| `app/care/` | Small clay-care page; header/footer can use popup |
| `app/faq/` | FAQ |
| `app/links/` | Instagram/Facebook link-in-bio page |

## Private Workshop

Everything under `app/workshop/` is private shop management.

- `orders/` — all WEB / IG / FB / UNI / OTH orders
- `orders/new/` — add a manual order
- `products/` — status, price, stock, cost breakdown
- `archive/` — unavailable products kept privately
- `custom-requests/` — full custom request, references, chat, notes, checklist and conversion to order
- `messages/` — fast access to custom conversations
- `customers/` — customer search, Whimsy Card IDs, gift history
- `stickers/` — sticker rules, progress and variable-size card series
- `finance/` — revenue, COGS, gross profit, expenses and estimated net profit
- `expenses/` — complete dated spending ledger (supplies, operating costs, equipment and more)
- `settings/` — shop rules and private settings

## Main reusable components

- `components/SiteHeader.tsx` — public navigation and active-page pills
- `components/SiteFooter.tsx` — compact footer
- `components/WhimsyAmbient.tsx` — twinkles, fireflies, leaves and butterfly
- `components/PageTransition.tsx` — smooth route transition
- `components/WhimsyWorldScene.tsx` — homepage fairy-world scene
- `components/CustomWorkshopScene.tsx` — Custom Creations illustration
- `components/CheckoutForm.tsx` — delivery/payment/confirmation modal
- `components/TrackOrderForm.tsx` — two-level guest tracking
- `components/AccountClient.tsx` — login/signup/account dashboard
- `components/workshop/` — private Workshop controls

## Colors, animations and spacing

Most visual styling is in:

```text
app/globals.css
```

The palette is warm cream + pastel blush + sage/soft green, with cocoa brown, moss, butter yellow and lavender accents.

## Main business settings

```text
lib/site-config.ts
```

This includes:
- contact details
- delivery rates
- sticker earning rules and default/demo card settings
- 2–4 day available delivery
- 10–14 day pre-order/custom making time
- currently enabled custom product types

## Brand assets

```text
public/brand/
```

Current files include:
- `mini-icon.png` — used in the top-left header
- `packaging-logo.png`
- `illustrated-emblem.png`
- `sticker-instructions-back.png`

The original reference material is also kept in `reference/`.
