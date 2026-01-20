-- Add status column to orders table
ALTER TABLE orders ADD COLUMN IF NOT EXISTS status TEXT DEFAULT 'verildi';

-- Update existing orders to have a default status
UPDATE orders SET status = 'verildi' WHERE status IS NULL;
