-- Kooj Ticketing initial PostgreSQL schema
-- Suitable for Supabase migrations

-- Extensions
create extension if not exists "pgcrypto";

-- Enumerations
create type ticket_status as enum ('issued', 'cancelled', 'checked_in');

-- Core entities
create table if not exists organizers (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique,
  contact_email text,
  contact_phone text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists events (
  id uuid primary key default gen_random_uuid(),
  organizer_id uuid not null references organizers(id) on delete cascade,
  title text not null,
  slug text not null,
  description text,
  venue text,
  starts_at timestamptz not null,
  ends_at timestamptz,
  timezone text,
  is_published boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (organizer_id, slug)
);

create table if not exists ticket_types (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references events(id) on delete cascade,
  name text not null,
  description text,
  price numeric(12,2) not null default 0,
  currency char(3) not null default 'INR',
  quantity_available integer,
  sales_start timestamptz,
  sales_end timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Orders and line items
create table if not exists orders (
  id uuid primary key default gen_random_uuid(),
  organizer_id uuid not null references organizers(id) on delete cascade,
  buyer_name text,
  buyer_email text,
  buyer_phone text,
  gst_number text,
  base_amount numeric(12,2) not null default 0,
  gst_rate numeric(5,2),
  gst_amount numeric(12,2) not null default 0,
  total_amount numeric(12,2) not null default 0,
  status text not null default 'pending',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references orders(id) on delete cascade,
  ticket_type_id uuid not null references ticket_types(id) on delete restrict,
  quantity integer not null default 1 check (quantity > 0),
  base_amount numeric(12,2) not null default 0,
  gst_rate numeric(5,2),
  gst_amount numeric(12,2) not null default 0,
  total_amount numeric(12,2) not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Issued tickets
create table if not exists tickets (
  id uuid primary key default gen_random_uuid(),
  order_item_id uuid not null references order_items(id) on delete cascade,
  ticket_type_id uuid not null references ticket_types(id) on delete restrict,
  event_id uuid not null references events(id) on delete cascade,
  status ticket_status not null default 'issued',
  attendee_name text,
  attendee_email text,
  issued_at timestamptz not null default now(),
  cancelled_at timestamptz,
  checked_in_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Check-in logs
create table if not exists check_in_logs (
  id uuid primary key default gen_random_uuid(),
  ticket_id uuid not null references tickets(id) on delete cascade,
  scanned_by text,
  scanned_at timestamptz not null default now(),
  location text,
  notes text
);

-- Helpful indexes
create index if not exists idx_events_organizer on events (organizer_id);
create index if not exists idx_ticket_types_event on ticket_types (event_id);
create index if not exists idx_orders_organizer on orders (organizer_id);
create index if not exists idx_order_items_order on order_items (order_id);
create index if not exists idx_tickets_event on tickets (event_id);
create index if not exists idx_check_in_logs_ticket on check_in_logs (ticket_id);
