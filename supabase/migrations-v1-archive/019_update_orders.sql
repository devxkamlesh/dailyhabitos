-- =============================================
-- 019: Update Orders Table for Plans System
-- Only needed if you ran 013_payments.sql before this update
-- For fresh installs, 013_payments.sql already has these columns
-- =============================================

-- Add new columns to orders table (IF NOT EXISTS for safety)
ALTER TABLE orders ADD COLUMN IF NOT EXISTS order_id VARCHAR(100);
ALTER TABLE orders ADD COLUMN IF NOT EXISTS currency VARCHAR(3) DEFAULT 'INR';
ALTER TABLE orders ADD COLUMN IF NOT EXISTS plan VARCHAR(20);
ALTER TABLE orders ADD COLUMN IF NOT EXISTS duration_months INTEGER DEFAULT 1;
ALTER TABLE orders ADD COLUMN IF NOT EXISTS payment_provider VARCHAR(20) DEFAULT 'razorpay';
ALTER TABLE orders ADD COLUMN IF NOT EXISTS signature TEXT;

-- Make package_id nullable (not needed for plan orders)
ALTER TABLE orders ALTER COLUMN package_id DROP NOT NULL;

-- Update status check constraint to include new statuses
ALTER TABLE orders DROP CONSTRAINT IF EXISTS orders_status_check;
ALTER TABLE orders ADD CONSTRAINT orders_status_check 
  CHECK (status IN ('pending', 'created', 'paid', 'completed', 'failed', 'refunded'));

-- Create index on order_id for Razorpay lookups
CREATE INDEX IF NOT EXISTS idx_orders_order_id ON orders(order_id);

-- Allow service role to manage orders
DROP POLICY IF EXISTS "Service can manage orders" ON orders;
CREATE POLICY "Service can manage orders" ON orders FOR ALL USING (true) WITH CHECK (true);
