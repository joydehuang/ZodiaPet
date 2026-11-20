alter table public.portrait_orders
  add column if not exists delivery_email text,
  add column if not exists delivery_email_sent_at timestamptz;
