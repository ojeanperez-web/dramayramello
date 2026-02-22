-- Add coupon tracking columns to payments table
ALTER TABLE public.payments 
ADD COLUMN coupon_code text DEFAULT NULL,
ADD COLUMN discount_amount integer DEFAULT 0;