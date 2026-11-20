alter table public.portrait_orders
  add column if not exists credit_account_id text,
  add column if not exists credit_user_id text,
  add column if not exists credit_customer_id text;
