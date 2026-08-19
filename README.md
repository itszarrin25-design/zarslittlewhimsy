# Zar's Little Whimsy

Zar's Little Whimsy is a custom handmade-shop website built with Next.js, TypeScript and Supabase.

## Main Features

- Public handmade-product storefront
- Shopping basket and checkout
- Custom creation requests and request-specific messaging
- Customer accounts and order history
- Order tracking
- Whimsy Card and sticker journey
- Private Whimsy Workshop for shop management
- Product and stock management
- Website, Instagram, Facebook and University/in-person orders
- Expenses, costing and sales reporting
- Packaging and material costing rules

## Development

npm install
npm run dev
npm run typecheck
npm run build

## Database

The production database uses Supabase.
For a fresh database setup, use database/schema.sql.
Do not commit Supabase service-role keys or local environment files.
See docs/SUPABASE_SETUP.md for setup information.

## Production Numbering

A fresh production database begins with:
WEB-0001
IG-0001
FB-0001
UNI-0001
CR-0001
WC-01-0001

Whimsy Card numbering starts separately for every sticker-card series.

## Demo Data

The project currently contains local Demo Mode data so the website can be developed and reviewed before Supabase is connected.
Demo records must not be inserted into the production database.

## Documentation

Additional project documentation is available in the docs directory.
