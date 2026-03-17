-- Migration: Add coupon_id to payment_order table
-- Date: 2026-01-23
-- Description: Add coupon tracking to payment orders

-- Add coupon_id column to payment_order
ALTER TABLE payment_order
ADD COLUMN coupon_id UUID REFERENCES coupon(id) ON DELETE SET NULL;

-- Add index for faster coupon lookups
CREATE INDEX idx_payment_order_coupon_id ON payment_order(coupon_id);

-- Add comment
COMMENT ON COLUMN payment_order.coupon_id IS 'Reference to coupon used for this order';
