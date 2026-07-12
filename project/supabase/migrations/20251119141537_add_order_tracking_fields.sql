/*
  # Add Order Tracking Fields

  1. Changes
    - Add tracking_number column for shipment tracking
    - Add carrier column for shipping carrier info
    - Add estimated_delivery column for delivery estimates
    - Add status_history column to track status changes over time
    - Create function to update status history automatically

  2. Notes
    - Status history stores timestamp and status for timeline view
    - Tracking info updated when order ships
*/

-- Add new columns for order tracking
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'orders' AND column_name = 'tracking_number'
  ) THEN
    ALTER TABLE orders ADD COLUMN tracking_number TEXT;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'orders' AND column_name = 'carrier'
  ) THEN
    ALTER TABLE orders ADD COLUMN carrier TEXT;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'orders' AND column_name = 'estimated_delivery'
  ) THEN
    ALTER TABLE orders ADD COLUMN estimated_delivery TIMESTAMPTZ;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'orders' AND column_name = 'status_history'
  ) THEN
    ALTER TABLE orders ADD COLUMN status_history JSONB DEFAULT '[]'::jsonb;
  END IF;
END $$;

-- Function to track status changes
CREATE OR REPLACE FUNCTION track_order_status_change()
RETURNS TRIGGER AS $$
BEGIN
  -- Only track if status actually changed
  IF NEW.status IS DISTINCT FROM OLD.status THEN
    NEW.status_history = COALESCE(OLD.status_history, '[]'::jsonb) || 
      jsonb_build_object(
        'status', NEW.status,
        'timestamp', now(),
        'note', CASE 
          WHEN NEW.status = 'pending' THEN 'Order placed successfully'
          WHEN NEW.status = 'processing' THEN 'Order is being prepared'
          WHEN NEW.status = 'shipped' THEN 'Order has been shipped'
          WHEN NEW.status = 'delivered' THEN 'Order delivered successfully'
          WHEN NEW.status = 'cancelled' THEN 'Order cancelled'
          ELSE 'Status updated'
        END
      );
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Drop trigger if exists and recreate
DROP TRIGGER IF EXISTS on_order_status_change ON orders;

CREATE TRIGGER on_order_status_change
  BEFORE UPDATE ON orders
  FOR EACH ROW
  EXECUTE FUNCTION track_order_status_change();

-- Initialize status_history for existing orders
UPDATE orders
SET status_history = jsonb_build_array(
  jsonb_build_object(
    'status', status,
    'timestamp', created_at,
    'note', 'Order placed successfully'
  )
)
WHERE status_history IS NULL OR status_history = '[]'::jsonb;
