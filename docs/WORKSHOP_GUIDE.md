# The Whimsy Workshop — Day-to-Day Guide

## Orders

One checkout always creates **one order number**, even if the basket contains five products.

Prefixes:

```text
WEB-0001  Website
IG-0001   Instagram
FB-0001   Facebook
UNI-0001  University / in-person
OTH-0001  Other manual sale
CR-0001   Custom request (not yet a sale)
```

### Shipping

Default: **ship everything together**.

If a website basket contains both Available and Pre-order products, the parcel waits until everything is ready. The customer may request separate shipping; the same delivery-rate logic applies to the additional parcel.

- Inside Dhaka: ৳70 per parcel
- Outside Dhaka: ৳120 per parcel

### Available / Pre-order timing

- Available: estimated delivery **2–4 days**
- Pre-order: estimated making time **10–14 days**, then delivery
- Custom: estimated making time **10–14 days** after details are agreed

## Products

Product codes use 3 digits:

```text
CLAY-K001
CLAY-K002
CLAY-P001
```

Statuses:
- Available
- Pre-order
- Sold Out
- Archived / Unavailable
- Draft

Archiving never deletes the product. It hides it from customers and keeps the complete record privately.

## Product cost breakdown

Each product has a private per-piece breakdown. You can include:
- clay/materials
- hardware
- paint/finishing
- packaging share
- sticker printing share
- thank-you/care card printing share
- any other product-specific cost

The product editor shows:
- Estimated Production Cost
- Packaging / Print Share
- Estimated Total Cost per Piece
- Selling Price
- Estimated Profit per Piece
- Estimated Profit Margin

For real accounting, **COGS (Cost of Goods Sold)** uses production-cost snapshots. Actual parcel packaging is entered once on the order so packaging is not double-counted.

## Sticker Journey — size is set per series

Each sticker series stores its own number of positions. The creation form starts with six slots, then **Add Another Sticker** can add #7, #8 and beyond for a future card.

Rules:
- 1 sticker with every qualifying order
- 2 stickers for 3+ items
- 3 stickers for 5+ items OR product subtotal of ৳600+
- only the highest reward applies per order
- complete every position in the customer’s current card series for a free little whimsy

Physical card numbers use:

```text
WC-01-0042
```

`01` is the sticker-card series and `0042` identifies that physical card.

The customer’s My Account shows a simple progress companion with exactly the number of positions in the current card series. The Workshop keeps the operational information: exact sticker designs, duplicate prevention, packing reminders, completion gifts and future card series.

## Gift History — private

For every customer, record completion gifts and other surprise gifts. The Workshop also shows what the customer has bought before so you can avoid repeating the same item.

Customers do not see private gift history or private spending-based gift logic.

## Custom Requests

A custom request is an inquiry, not a sale.

Customer submits:
- Keychain or Phone Charm
- name and email
- Instagram username optional
- quantity
- theme / idea
- colors
- budget optional
- needed-by date optional
- reference images
- notes

Inside the Workshop, opening `CR-xxxx` shows:
- original request information
- clickable reference images
- one-click message thread
- Private Maker Notes
- private task checklist
- Agreed Custom Details shared summary
- quote
- Convert to Order form

When converted, it gets a real `WEB-xxxx` order number while the custom-request conversation/history stays intact.

## Customer accounts

Creating an account is optional.

Signup requires:
- Name
- Email
- Password
- Confirm password

Later the customer can save phone and default address in My Account. Checkout auto-fills those values, but they remain editable. A guest can later link an older order using Whimsy No. + the phone number used for that order.

## Guest checkout and tracking

Guest checkout requires name, phone and delivery address. Email is optional.

After checkout, a confirmation modal shows the Whimsy No. and asks the customer to save/screenshot it.

Tracking levels:
1. Whimsy No. only → safe order status/timeline/tracking
2. Whimsy No. + matching phone → full order details

## Product editing and archive

In **Workshop → Products**, open a product to edit its public details, stock, status, product photo and private cost rows. The status can also be changed quickly from the product list.

`Archived / Unavailable` means hidden from customers, not deleted. Restore it later from **Workshop → Product Archive**.

Cancelling an order restores reserved stock for Available items; reopening a cancelled order reserves the stock again when sufficient stock exists.

## Exact sticker history

A customer profile keeps the exact sticker code/name, physical card ID and related order for designs already sent. This is private packing information and is used to avoid duplicates on the same physical sticker card.

## Private spending-based gift reminders

Use **Workshop → Settings** to create private lifetime-product-spend thresholds and a private gift reminder for each tier. These thresholds are never exposed in customer pages.

When an order crosses an unfulfilled tier, the packing helper surfaces the private reminder. If you include the gift, record it with the parcel so it becomes part of that customer's private Gift History.

## Demo cases

See `TEST_THE_SITE.md` for the exact demo orders/customers/requests to click while learning the website.
