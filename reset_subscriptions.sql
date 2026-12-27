-- ============================================
-- Reset subscriptions for fresh testing
-- Run in Supabase SQL Editor
-- ============================================

-- 1. See current subscriptions
SELECT id, user_id, phone_number, status, checkout_request_id, merchant_request_id, created_at
FROM public.subscriptions
ORDER BY created_at DESC;

-- 2. DELETE ALL subscriptions (nuclear reset)
-- DELETE FROM public.subscriptions;

-- 3. Reset only ONE user's subscription to pending (safer)
-- Replace the user_id below with the actual user_id
UPDATE public.subscriptions
SET status = 'pending',
    checkout_request_id = NULL,
    merchant_request_id = NULL,
    safaricom_response = NULL
WHERE user_id = '444f80b8-3bfc-41aa-9f5a-b035b554f5f2';
