-- Zar's Little Whimsy — Supabase schema (V2)
-- Run once in Supabase SQL Editor on a fresh project.

create extension if not exists pgcrypto;

create type public.app_role as enum ('customer','admin');
create type public.product_status as enum ('available','preorder','soldout','archived','draft');
create type public.order_source as enum ('WEB','IG','FB','UNI','OTH');
create type public.order_status as enum ('received','confirmed','production','ready','packed','ready_ship','shipped','delivered','cancelled');
create type public.payment_method as enum ('COD','bKash','Cash');
create type public.payment_status as enum ('unpaid','verification','paid');
create type public.shipping_mode as enum ('together','separate');
create type public.request_status as enum ('new','reviewing','info_needed','quote_sent','accepted','declined','converted');
create type public.cost_kind as enum ('production','pricing_overhead');

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text,
  full_name text,
  phone text,
  default_address text,
  default_district text,
  role public.app_role not null default 'customer',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  insert into public.profiles(id,email,full_name)
  values(new.id,new.email,new.raw_user_meta_data->>'full_name')
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
after insert on auth.users
for each row execute procedure public.handle_new_user();

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer set search_path = public
as $$
  select exists(select 1 from public.profiles where id = auth.uid() and role = 'admin');
$$;

create table public.customers (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid references public.profiles(id) on delete set null,
  name text not null,
  phone text,
  email text,
  instagram text,
  private_notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index customers_phone_idx on public.customers(phone);
create index customers_email_idx on public.customers(lower(email));
create index customers_profile_idx on public.customers(profile_id);

create table public.products (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  slug text not null unique,
  name text not null,
  category text not null,
  description text not null default '',
  price numeric(12,2) not null check(price >= 0),
  status public.product_status not null default 'draft',
  stock integer check(stock is null or stock >= 0),
  image_url text,
  image_urls text[] not null default '{}',
  colors text[] not null default '{}',
  weight_grams numeric(12,2) check(weight_grams is null or weight_grams >= 0),
  dimension_length numeric(12,2) check(dimension_length is null or dimension_length > 0),
  dimension_width numeric(12,2) check(dimension_width is null or dimension_width > 0),
  dimension_height numeric(12,2) check(dimension_height is null or dimension_height > 0),
  dimension_unit text check(dimension_unit is null or dimension_unit in ('cm','mm')),
  material_recipe jsonb not null default '{"small":0,"medium":0,"large":0}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.product_cost_rows (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  label text not null,
  amount numeric(12,2) not null default 0 check(amount >= 0),
  kind public.cost_kind not null default 'production',
  sort_order integer not null default 0
);
create index product_cost_product_idx on public.product_cost_rows(product_id);

create table public.product_reviews (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  customer_name text,
  rating integer not null check(rating between 1 and 5),
  comment text not null,
  approved boolean not null default true,
  created_at timestamptz not null default now()
);
create index product_reviews_product_idx on public.product_reviews(product_id,created_at desc);


create table public.packaging_supplies (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  kind text not null check(kind in ('print','insert','small_package','outer_package','material','other')),
  quantity numeric(14,3) not null check(quantity > 0),
  total_cost numeric(12,2) not null check(total_cost >= 0),
  capacity integer check(capacity is null or capacity > 0),
  unit text not null default 'piece' check(unit in ('piece','g','ml')),
  material_role text check(material_role is null or material_role in ('clay','varnish')),
  active boolean not null default true,
  created_at timestamptz not null default now()
);

create table public.material_usage_presets (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  clay_grams numeric(12,3) not null default 0 check(clay_grams >= 0),
  varnish_ml numeric(12,3) not null default 0 check(varnish_ml >= 0),
  sort_order integer not null check(sort_order between 1 and 3),
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(sort_order)
);
insert into public.material_usage_presets(name,clay_grams,varnish_ml,sort_order) values
('Small charm',5,.3,1),('Medium charm',9,.5,2),('Large / Main charm',15,.8,3)
on conflict(sort_order) do nothing;

create table public.order_sequences (
  prefix text primary key,
  last_value integer not null default 0
);
insert into public.order_sequences(prefix,last_value) values
('WEB',0),('IG',0),('FB',0),('UNI',0),('OTH',0),('CR',0)
on conflict do nothing;

create or replace function public.next_reference_number(p_prefix text)
returns text
language plpgsql
security definer set search_path = public
as $$
declare n integer;
begin
  update public.order_sequences
  set last_value = last_value + 1
  where prefix = p_prefix
  returning last_value into n;
  if n is null then
    raise exception 'Unknown reference prefix %', p_prefix;
  end if;
  return p_prefix || '-' || lpad(n::text,4,'0');
end;
$$;

create table public.orders (
  id uuid primary key default gen_random_uuid(),
  order_number text not null unique,
  source public.order_source not null,
  customer_id uuid references public.customers(id) on delete set null,
  profile_id uuid references public.profiles(id) on delete set null,
  customer_name text not null,
  phone text,
  email text,
  delivery_address text,
  delivery_zone text check(delivery_zone is null or delivery_zone in ('inside','outside')),
  status public.order_status not null default 'received',
  payment_method public.payment_method not null,
  payment_status public.payment_status not null default 'unpaid',
  bkash_sender_number text,
  bkash_transaction_id text,
  shipping_mode public.shipping_mode not null default 'together',
  contains_preorder boolean not null default false,
  product_subtotal numeric(12,2) not null default 0,
  delivery_charge numeric(12,2) not null default 0,
  extra_delivery_charge numeric(12,2) not null default 0,
  packaging_cost numeric(12,2) not null default 0,
  sticker_count integer not null default 0,
  special_instructions text,
  courier_name text,
  courier_tracking_number text,
  extras_recorded_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index orders_customer_idx on public.orders(customer_id);
create index orders_profile_idx on public.orders(profile_id);
create index orders_phone_idx on public.orders(phone);

create table public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  product_id uuid references public.products(id) on delete set null,
  product_code_snapshot text not null,
  product_name_snapshot text not null,
  quantity integer not null check(quantity > 0),
  unit_price_snapshot numeric(12,2) not null check(unit_price_snapshot >= 0),
  production_cost_snapshot numeric(12,2) not null default 0 check(production_cost_snapshot >= 0)
);
create index order_items_order_idx on public.order_items(order_id);

create table public.sticker_series (
  id uuid primary key default gen_random_uuid(),
  series_number text not null unique,
  name text not null,
  size integer not null default 6 check(size between 1 and 20),
  front_image_url text,
  active boolean not null default true,
  created_at timestamptz not null default now()
);

create table public.sticker_designs (
  id uuid primary key default gen_random_uuid(),
  series_id uuid not null references public.sticker_series(id) on delete cascade,
  code text not null unique,
  name text not null,
  image_url text,
  position integer not null check(position between 1 and 20),
  unique(series_id, position)
);

create table public.card_sequences (
  series_number text primary key,
  last_value integer not null default 0
);

create or replace function public.next_whimsy_card_id(p_series text)
returns text
language plpgsql
security definer set search_path = public
as $$
declare n integer;
begin
  insert into public.card_sequences(series_number,last_value) values(p_series,0)
  on conflict(series_number) do nothing;
  update public.card_sequences set last_value = last_value + 1 where series_number = p_series returning last_value into n;
  return 'WC-' || p_series || '-' || lpad(n::text,4,'0');
end;
$$;

create table public.whimsy_cards (
  card_id text primary key,
  customer_id uuid not null references public.customers(id) on delete cascade,
  series_id uuid not null references public.sticker_series(id),
  progress integer not null default 0 check(progress between 0 and 20),
  issued_at timestamptz not null default now(),
  completed_at timestamptz
);
create index whimsy_cards_customer_idx on public.whimsy_cards(customer_id);

create table public.sticker_history (
  id uuid primary key default gen_random_uuid(),
  card_id text not null references public.whimsy_cards(card_id) on delete cascade,
  design_id uuid not null references public.sticker_designs(id),
  order_id uuid references public.orders(id) on delete set null,
  sent_at timestamptz not null default now(),
  unique(card_id, design_id)
);

create table public.gift_history (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid not null references public.customers(id) on delete cascade,
  order_id uuid references public.orders(id) on delete set null,
  gift_name text not null,
  product_id uuid references public.products(id) on delete set null,
  gift_type text not null,
  private_note text,
  sent_at timestamptz not null default now()
);
create index gift_history_customer_idx on public.gift_history(customer_id);

create table public.private_gift_tiers (
  id uuid primary key default gen_random_uuid(),
  threshold numeric(12,2) not null check(threshold >= 0),
  gift_note text not null,
  active boolean not null default true
);

create table public.custom_requests (
  id uuid primary key default gen_random_uuid(),
  request_number text not null unique,
  customer_id uuid references public.customers(id) on delete set null,
  profile_id uuid references public.profiles(id) on delete set null,
  customer_name text not null,
  email text not null,
  instagram text,
  product_type text not null,
  quantity integer not null default 1 check(quantity > 0),
  theme text not null,
  colors text,
  budget text,
  needed_by text,
  customer_notes text,
  status public.request_status not null default 'new',
  agreed_details text,
  private_maker_notes text,
  quoted_price numeric(12,2) check(quoted_price is null or quoted_price >= 0),
  estimated_production_cost numeric(12,2) check(estimated_production_cost is null or estimated_production_cost >= 0),
  converted_order_id uuid references public.orders(id) on delete set null,
  guest_token_hash text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index custom_requests_profile_idx on public.custom_requests(profile_id);
create index custom_requests_email_idx on public.custom_requests(lower(email));

create table public.custom_request_references (
  id uuid primary key default gen_random_uuid(),
  request_id uuid not null references public.custom_requests(id) on delete cascade,
  storage_path text not null,
  original_name text,
  created_at timestamptz not null default now()
);

create table public.custom_request_tasks (
  id uuid primary key default gen_random_uuid(),
  request_id uuid not null references public.custom_requests(id) on delete cascade,
  text text not null,
  done boolean not null default false,
  sort_order integer not null default 0
);

create table public.custom_messages (
  id uuid primary key default gen_random_uuid(),
  request_id uuid not null references public.custom_requests(id) on delete cascade,
  sender text not null check(sender in ('customer','zar')),
  body text not null,
  attachment_url text,
  read_by_customer boolean not null default false,
  read_by_admin boolean not null default false,
  created_at timestamptz not null default now()
);
create index custom_messages_request_idx on public.custom_messages(request_id,created_at);

create table public.expenses (
  id uuid primary key default gen_random_uuid(),
  expense_date date not null default current_date,
  category text not null,
  description text,
  amount numeric(12,2) not null check(amount >= 0),
  expense_kind text not null default 'operating' check(expense_kind in ('direct_supply','operating','equipment')),
  created_at timestamptz not null default now()
);

-- Storage buckets.
insert into storage.buckets(id,name,public) values('product-images','product-images',true)
on conflict(id) do nothing;
insert into storage.buckets(id,name,public) values('custom-references','custom-references',false)
on conflict(id) do nothing;

-- RLS
alter table public.profiles enable row level security;
alter table public.customers enable row level security;
alter table public.products enable row level security;
alter table public.product_cost_rows enable row level security;
alter table public.product_reviews enable row level security;
alter table public.packaging_supplies enable row level security;
alter table public.material_usage_presets enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;
alter table public.sticker_series enable row level security;
alter table public.sticker_designs enable row level security;
alter table public.whimsy_cards enable row level security;
alter table public.sticker_history enable row level security;
alter table public.gift_history enable row level security;
alter table public.private_gift_tiers enable row level security;
alter table public.custom_requests enable row level security;
alter table public.custom_request_references enable row level security;
alter table public.custom_request_tasks enable row level security;
alter table public.custom_messages enable row level security;
alter table public.expenses enable row level security;

create policy "profiles own read" on public.profiles for select using(id = auth.uid() or public.is_admin());
create policy "profiles own update" on public.profiles for update using(id = auth.uid() or public.is_admin()) with check(id = auth.uid() or public.is_admin());

create policy "public shop reads visible products" on public.products for select using(status in ('available','preorder','soldout') or public.is_admin());
create policy "admin manages products" on public.products for all using(public.is_admin()) with check(public.is_admin());
create policy "admin only product costs" on public.product_cost_rows for all using(public.is_admin()) with check(public.is_admin());
create policy "public reads approved product reviews" on public.product_reviews for select using(approved = true or public.is_admin());
create policy "admin manages product reviews" on public.product_reviews for all using(public.is_admin()) with check(public.is_admin());
create policy "admin manages packaging supplies" on public.packaging_supplies for all using(public.is_admin()) with check(public.is_admin());
create policy "admin manages material usage presets" on public.material_usage_presets for all using(public.is_admin()) with check(public.is_admin());

create policy "customer reads own orders" on public.orders for select using(profile_id = auth.uid() or public.is_admin());
create policy "customer reads own order items" on public.order_items for select using(exists(select 1 from public.orders o where o.id = order_id and (o.profile_id = auth.uid() or public.is_admin())));
create policy "admin manages orders" on public.orders for all using(public.is_admin()) with check(public.is_admin());
create policy "admin manages order items" on public.order_items for all using(public.is_admin()) with check(public.is_admin());

create policy "public reads sticker series" on public.sticker_series for select using(true);
create policy "public reads sticker designs" on public.sticker_designs for select using(true);
create policy "admin manages sticker series" on public.sticker_series for all using(public.is_admin()) with check(public.is_admin());
create policy "admin manages sticker designs" on public.sticker_designs for all using(public.is_admin()) with check(public.is_admin());
create policy "customer reads own customer record" on public.customers for select using(profile_id = auth.uid() or public.is_admin());
create policy "admin manages customers" on public.customers for all using(public.is_admin()) with check(public.is_admin());
create policy "customer reads own whimsy cards" on public.whimsy_cards for select using(public.is_admin() or exists(select 1 from public.customers c where c.id = customer_id and c.profile_id = auth.uid()));
create policy "admin manages cards" on public.whimsy_cards for all using(public.is_admin()) with check(public.is_admin());
create policy "customer reads own sticker history" on public.sticker_history for select using(public.is_admin() or exists(select 1 from public.whimsy_cards wc join public.customers c on c.id = wc.customer_id where wc.card_id = sticker_history.card_id and c.profile_id = auth.uid()));
create policy "admin manages sticker history" on public.sticker_history for all using(public.is_admin()) with check(public.is_admin());
create policy "admin manages gift history" on public.gift_history for all using(public.is_admin()) with check(public.is_admin());
create policy "admin manages private gift tiers" on public.private_gift_tiers for all using(public.is_admin()) with check(public.is_admin());
create policy "admin manages expenses" on public.expenses for all using(public.is_admin()) with check(public.is_admin());

create policy "customer reads own custom requests" on public.custom_requests for select using(profile_id = auth.uid() or public.is_admin());
create policy "customer reads own custom tasks only admin" on public.custom_request_tasks for select using(public.is_admin());
create policy "customer reads own custom messages" on public.custom_messages for select using(public.is_admin() or exists(select 1 from public.custom_requests r where r.id = request_id and r.profile_id = auth.uid()));
create policy "customer adds own custom messages" on public.custom_messages for insert with check(sender = 'customer' and exists(select 1 from public.custom_requests r where r.id = request_id and r.profile_id = auth.uid()));
create policy "admin manages custom requests" on public.custom_requests for all using(public.is_admin()) with check(public.is_admin());
create policy "admin manages custom references" on public.custom_request_references for all using(public.is_admin()) with check(public.is_admin());
create policy "admin manages custom tasks" on public.custom_request_tasks for all using(public.is_admin()) with check(public.is_admin());
create policy "admin manages custom messages" on public.custom_messages for all using(public.is_admin()) with check(public.is_admin());

-- Storage policies. Product images are public-readable; only admins write.
create policy "product images public read" on storage.objects for select using(bucket_id = 'product-images');
create policy "admin product images write" on storage.objects for all using(bucket_id = 'product-images' and public.is_admin()) with check(bucket_id = 'product-images' and public.is_admin());
create policy "admin custom references" on storage.objects for all using(bucket_id = 'custom-references' and public.is_admin()) with check(bucket_id = 'custom-references' and public.is_admin());
-- Zar's Little Whimsy V2.3 — live color variants, editable costing rules, packaging usage
-- Run once after the V2.2 review/illustration-costing patch if Supabase is connected.

create table if not exists public.product_variants (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  color text not null,
  stock integer check(stock is null or stock >= 0),
  image_urls text[] not null default '{}',
  main_image_url text,
  sort_order integer not null default 0,
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(product_id,color)
);
create index if not exists product_variants_product_idx on public.product_variants(product_id,sort_order);

alter table public.order_items add column if not exists selected_color_snapshot text;
alter table public.orders add column if not exists packaging_usage jsonb not null default '{}'::jsonb;
alter table public.packaging_supplies add column if not exists pack_count integer check(pack_count is null or pack_count > 0);
alter table public.packaging_supplies add column if not exists pieces_per_pack numeric(14,3) check(pieces_per_pack is null or pieces_per_pack > 0);
alter table public.packaging_supplies add column if not exists cost_per_pack numeric(12,2) check(cost_per_pack is null or cost_per_pack >= 0);

create table if not exists public.costing_rules (
  id uuid primary key default gen_random_uuid(),
  supply_id uuid not null references public.packaging_supplies(id) on delete cascade,
  basis text not null check(basis in ('per_item','per_order','per_parcel','reward_earned','card_needed','outer_fit','manual')),
  quantity numeric(12,3) not null default 1 check(quantity >= 0),
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(supply_id)
);

alter table public.product_variants enable row level security;
alter table public.costing_rules enable row level security;
drop policy if exists "public reads active product variants" on public.product_variants;
create policy "public reads active product variants" on public.product_variants for select using(active = true);
drop policy if exists "admin manages product variants" on public.product_variants;
create policy "admin manages product variants" on public.product_variants for all using(public.is_admin()) with check(public.is_admin());
drop policy if exists "admin manages costing rules" on public.costing_rules;
create policy "admin manages costing rules" on public.costing_rules for all using(public.is_admin()) with check(public.is_admin());

create or replace function public.decrement_variant_stock(p_variant_id uuid, p_qty integer)
returns boolean language plpgsql security definer set search_path=public as $$
begin
  if p_qty <= 0 then return false; end if;
  update public.product_variants set stock=stock-p_qty,updated_at=now()
  where id=p_variant_id and active=true and stock is not null and stock>=p_qty;
  if found then return true; end if;
  return exists(select 1 from public.product_variants where id=p_variant_id and active=true and stock is null);
end;$$;

create or replace function public.increment_variant_stock(p_variant_id uuid, p_qty integer)
returns void language plpgsql security definer set search_path=public as $$
begin
  update public.product_variants set stock=stock+p_qty,updated_at=now() where id=p_variant_id and stock is not null;
end;$$;

create or replace function public.decrement_product_stock(p_product_id uuid, p_qty integer)
returns boolean language plpgsql security definer set search_path=public as $$
begin
  if p_qty <= 0 then return false; end if;
  update public.products set stock=stock-p_qty,updated_at=now() where id=p_product_id and stock is not null and stock>=p_qty;
  if found then return true; end if;
  return exists(select 1 from public.products where id=p_product_id and stock is null);
end;$$;

create or replace function public.increment_product_stock(p_product_id uuid, p_qty integer)
returns void language plpgsql security definer set search_path=public as $$
begin
  update public.products set stock=stock+p_qty,updated_at=now() where id=p_product_id and stock is not null;
end;$$;

-- Stock mutation helpers are server-only. The public storefront goes through the order API,
-- which re-checks inventory using the service-role client before changing stock.
revoke execute on function public.decrement_variant_stock(uuid,integer) from public, anon, authenticated;
revoke execute on function public.increment_variant_stock(uuid,integer) from public, anon, authenticated;
revoke execute on function public.decrement_product_stock(uuid,integer) from public, anon, authenticated;
revoke execute on function public.increment_product_stock(uuid,integer) from public, anon, authenticated;
grant execute on function public.decrement_variant_stock(uuid,integer) to service_role;
grant execute on function public.increment_variant_stock(uuid,integer) to service_role;
grant execute on function public.decrement_product_stock(uuid,integer) to service_role;
grant execute on function public.increment_product_stock(uuid,integer) to service_role;

-- V2.5 private business ideas notebook
create table if not exists public.business_ideas (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  body text not null,
  status text not null default 'idea' check(status in ('idea','planned','in_progress','done')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.business_ideas enable row level security;
drop policy if exists "admin manages business ideas" on public.business_ideas;
create policy "admin manages business ideas" on public.business_ideas for all using(public.is_admin()) with check(public.is_admin());
