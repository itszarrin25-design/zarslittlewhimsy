# Supabase Setup

Supabase provides the live database, customer/admin authentication and image storage.

## 1. Create a Supabase project

Keep these values:
- Project URL
- anon/public key
- service-role key

Never expose the service-role key in browser code or GitHub.

## 2. Run the schema

Open Supabase → SQL Editor and run:

```text
database/schema.sql
```

This creates the live tables for products, private costs, orders, customers, variable-size sticker cards, gift history, custom requests/messages/tasks, expenses and security rules.

Optionally run:

```text
database/demo-seed.sql
```

for initial sticker-series data while testing. Existing demo series can still contain six designs.

## 3. Create `.env.local`

Copy `.env.example` to `.env.local` and fill it:

```env
NEXT_PUBLIC_SUPABASE_URL=...
NEXT_PUBLIC_SUPABASE_ANON_KEY=...
SUPABASE_SERVICE_ROLE_KEY=...
NEXT_PUBLIC_SITE_URL=http://localhost:3000
NEXT_PUBLIC_BKASH_NUMBER=...
```

Restart `npm run dev` after editing environment variables.

## 4. Make your admin account

Create/log in through `/account` using:

```text
zarslittlewhimsy@gmail.com
```

Then in Supabase SQL Editor:

```sql
update public.profiles
set role = 'admin'
where email = 'zarslittlewhimsy@gmail.com';
```

Sign out and back in. The **Workshop** shortcut will now appear only for the admin account.

## 5. Security checks before launch

Verify:
- a normal customer cannot open `/workshop`
- customers cannot read production costs, gift history, private notes or private gift tiers
- customer A cannot see customer B’s orders/messages
- custom reference images stay private
- `SUPABASE_SERVICE_ROLE_KEY` is never committed to GitHub
