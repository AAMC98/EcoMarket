CREATE TABLE IF NOT EXISTS public.orders (
  id bigserial PRIMARY KEY,
  user_id text,
  product text,
  amount numeric,
  created_at timestamptz DEFAULT now()
);
