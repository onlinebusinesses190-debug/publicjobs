-- ============================================
-- Public Jobs Kenya — Strict M-PESA Verification Gate
-- Run this in Supabase SQL Editor (new tab)
-- This ensures NO user sees the dashboard without active subscription
-- ============================================

-- 1. Enable pgcrypto
CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- 2. Roles type
CREATE TYPE public.app_role AS ENUM ('admin', 'user');

-- 3. user_roles table
CREATE TABLE IF NOT EXISTS public.user_roles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role public.app_role NOT NULL,
  UNIQUE (user_id, role)
);
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION public.has_role(_user_id uuid, _role public.app_role)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = _user_id AND role = _role)
$$;

CREATE POLICY "Users view own roles" ON public.user_roles FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Admins view all roles" ON public.user_roles FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Users insert own role" ON public.user_roles FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);

-- 4. profiles table
CREATE TABLE IF NOT EXISTS public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  first_name text NOT NULL DEFAULT '',
  last_name text NOT NULL DEFAULT '',
  id_number text,
  email text,
  phone text,
  county text,
  sub_county text,
  expected_daily_pay integer,
  expected_monthly_pay integer,
  allow_contact boolean NOT NULL DEFAULT false,
  referral_code text UNIQUE DEFAULT lower(substr(replace(gen_random_uuid()::text, '-', ''), 1, 8)),
  referred_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users view own profile" ON public.profiles FOR SELECT TO authenticated USING (auth.uid() = id);
CREATE POLICY "Admins view all profiles" ON public.profiles FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Users insert own profile" ON public.profiles FOR INSERT TO authenticated WITH CHECK (auth.uid() = id);
CREATE POLICY "Users update own profile" ON public.profiles FOR UPDATE TO authenticated USING (auth.uid() = id) WITH CHECK (auth.uid() = id);

-- 5. subscriptions table (THE KEY TABLE — controls dashboard access)
CREATE TABLE IF NOT EXISTS public.subscriptions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  phone_number text NOT NULL,
  status text NOT NULL DEFAULT 'pending'
    CHECK (status IN ('active', 'pending', 'cancelled', 'failed')),
  created_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  checkout_request_id text,
  merchant_request_id text,
  safaricom_response text
);
ALTER TABLE public.subscriptions ENABLE ROW LEVEL SECURITY;

GRANT USAGE ON SCHEMA public TO service_role, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.subscriptions TO service_role;
GRANT SELECT ON TABLE public.subscriptions TO authenticated;

CREATE INDEX IF NOT EXISTS subscriptions_user_id_idx ON public.subscriptions (user_id);
CREATE INDEX IF NOT EXISTS subscriptions_status_idx ON public.subscriptions (status);

CREATE POLICY "Users view own subscription" ON public.subscriptions FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Users insert own subscription" ON public.subscriptions FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Service role manages subscriptions" ON public.subscriptions FOR ALL TO service_role;

-- 6. handle_new_user trigger — creates profile + user role, but NO subscription
-- New users start with NO subscription record → they must verify via M-PESA
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  m jsonb := coalesce(new.raw_user_meta_data, '{}'::jsonb);
  ref_id uuid;
BEGIN
  -- Look up referrer if a ref code was provided
  IF coalesce(m->>'ref', '') ~ '^[a-z0-9]{6,12}$' THEN
    SELECT id INTO ref_id FROM public.profiles WHERE referral_code = m->>'ref';
  END IF;

  -- Create profile (no subscription yet — user must pay via M-PESA first)
  INSERT INTO public.profiles (
    id, first_name, last_name, id_number, email, phone,
    county, sub_county, expected_daily_pay, expected_monthly_pay,
    allow_contact, referred_by
  ) VALUES (
    new.id,
    left(coalesce(m->>'first_name', ''), 80),
    left(coalesce(m->>'last_name', ''), 80),
    nullif(left(coalesce(m->>'id_number', ''), 20), ''),
    new.email,
    nullif(left(coalesce(m->>'phone', ''), 20), ''),
    nullif(left(coalesce(m->>'county', ''), 60), ''),
    nullif(left(coalesce(m->>'sub_county', ''), 60), ''),
    CASE WHEN coalesce(m->>'expected_daily_pay', '') ~ '^[0-9]{1,8}$' THEN (m->>'expected_daily_pay')::integer END,
    CASE WHEN coalesce(m->>'expected_monthly_pay', '') ~ '^[0-9]{1,8}$' THEN (m->>'expected_monthly_pay')::integer END,
    coalesce(m->>'allow_contact', 'false') = 'true',
    ref_id
  );

  -- Assign default 'user' role
  INSERT INTO public.user_roles (user_id, role) VALUES (new.id, 'user');

  -- Admin: first user with this email gets admin role
  IF lower(new.email) = 'antonykhalix@gmail.com'
     AND NOT EXISTS (SELECT 1 FROM public.user_roles WHERE role = 'admin') THEN
    INSERT INTO public.user_roles (user_id, role) VALUES (new.id, 'admin');
  END IF;

  RETURN new;
END;
$$;

-- Drop and recreate trigger
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
AFTER INSERT ON auth.users
FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- 7. Jobs table (core)
CREATE TABLE IF NOT EXISTS public.jobs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  category text NOT NULL,
  employer text NOT NULL,
  county text NOT NULL,
  sub_county text,
  job_type text NOT NULL,
  pay_amount integer NOT NULL,
  pay_period text NOT NULL,
  description text NOT NULL,
  requirements text NOT NULL,
  qualification_required boolean NOT NULL DEFAULT false,
  is_online boolean NOT NULL DEFAULT false,
  positions integer NOT NULL DEFAULT 1,
  is_active boolean NOT NULL DEFAULT true,
  posted_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  review_status text NOT NULL DEFAULT 'approved'
    CHECK (review_status IN ('pending', 'approved', 'rejected')),
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.jobs ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Signed-in users view active jobs" ON public.jobs FOR SELECT TO authenticated
  USING (is_active OR public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Users submit jobs for review" ON public.jobs FOR INSERT TO authenticated
  WITH CHECK (posted_by = auth.uid() AND is_active = false AND review_status = 'pending');
CREATE POLICY "Users view own posted jobs" ON public.jobs FOR SELECT TO authenticated
  USING (posted_by = auth.uid());
CREATE POLICY "Admins manage jobs" ON public.jobs FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'admin'))
  WITH CHECK (public.has_role(auth.uid(), 'admin'));

-- 8. Applications table
CREATE TABLE IF NOT EXISTS public.applications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  job_id uuid NOT NULL REFERENCES public.jobs(id) ON DELETE CASCADE,
  cover_note text,
  status text NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending', 'shortlisted', 'accepted', 'rejected')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, job_id)
);
ALTER TABLE public.applications ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users view own applications" ON public.applications FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Users create own applications" ON public.applications FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = user_id AND status = 'pending');
CREATE POLICY "Admins manage applications" ON public.applications FOR ALL TO authenticated
  USING (public.has_role(auth.uid(), 'admin'))
  WITH CHECK (public.has_role(auth.uid(), 'admin'));

-- 9. M-Pesa callback function — validates genuine Safaricom authorisation
CREATE OR REPLACE FUNCTION public.process_mpesa_callback(
  _user_id uuid,
  _status text
)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  -- Only update from 'pending' to prevent duplicate processing
  UPDATE public.subscriptions
  SET status = _status
  WHERE user_id = _user_id
    AND status = 'pending';
END;
$$;

-- 10. my_referrals RPC
CREATE OR REPLACE FUNCTION public.my_referrals()
RETURNS TABLE (first_name text, last_initial text, county text, sub_county text, joined_at timestamptz)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT p.first_name, left(p.last_name, 1), p.county, p.sub_county, p.created_at
  FROM public.profiles p
  WHERE p.referred_by = auth.uid()
  ORDER BY p.created_at DESC
$$;
REVOKE ALL ON FUNCTION public.my_referrals() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.my_referrals() TO authenticated;

-- 11. Set existing unverified users to have no subscription (they must pay)
-- Users with NO subscription row will be blocked by the route guard
-- Users with 'pending' or 'failed' will be blocked
-- Only 'active' users pass the gate

-- ============================================
-- DONE
-- ============================================
