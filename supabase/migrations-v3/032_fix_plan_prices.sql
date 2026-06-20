-- =============================================
-- Daily Habit OS - V3: Fix subscription plan prices
-- =============================================
-- The subscription page reads prices from subscription_plan.price_monthly /
-- price_yearly, which the whole app treats as RUPEES. Some rows were seeded in
-- paise (e.g. 19900 → shown as ₹19,900), making the prices look huge.
-- The actual Razorpay charge uses the hardcoded PLAN_PRICING (₹49 / ₹89), so
-- this only corrects the *displayed* values to match.
-- Safe to run multiple times.
-- =============================================

UPDATE subscription_plan SET price_monthly = 49,  price_yearly = 399 WHERE key = 'pro';
UPDATE subscription_plan SET price_monthly = 89,  price_yearly = 719 WHERE key = 'premium';

-- Verify
SELECT key, name, price_monthly, price_yearly FROM subscription_plan ORDER BY sort_order;
