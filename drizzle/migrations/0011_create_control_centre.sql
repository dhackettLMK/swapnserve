CREATE TABLE public.control_centre (
  id text PRIMARY KEY DEFAULT 'main',
  state jsonb NOT NULL DEFAULT '{}'::jsonb,
  version integer NOT NULL DEFAULT 0,
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT ALL ON public.control_centre TO service_role;
ALTER TABLE public.control_centre ENABLE ROW LEVEL SECURITY;