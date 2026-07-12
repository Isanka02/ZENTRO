/*
  # Add Discount Codes RLS Policies

  1. Changes
    - Add RLS policies for discount_codes table
    - Allow public to read active discount codes
    - Allow admins to manage discount codes
    - Track discount usage

  2. Security
    - Customers can view active, non-expired codes
    - Only admins can create, update, and delete codes
    - Strict validation on discount application
*/

-- Enable RLS if not already enabled
ALTER TABLE discount_codes ENABLE ROW LEVEL SECURITY;

-- Drop existing policies if any
DROP POLICY IF EXISTS "Anyone can view active discount codes" ON discount_codes;
DROP POLICY IF EXISTS "Admins can insert discount codes" ON discount_codes;
DROP POLICY IF EXISTS "Admins can update discount codes" ON discount_codes;
DROP POLICY IF EXISTS "Admins can delete discount codes" ON discount_codes;

-- Policy: Anyone can view active, non-expired discount codes
CREATE POLICY "Anyone can view active discount codes"
  ON discount_codes
  FOR SELECT
  TO authenticated
  USING (
    active = true AND
    (expires_at IS NULL OR expires_at > now()) AND
    (max_uses IS NULL OR used_count < max_uses)
  );

-- Policy: Admins can insert discount codes
CREATE POLICY "Admins can insert discount codes"
  ON discount_codes
  FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role = 'admin'
    )
  );

-- Policy: Admins can update discount codes
CREATE POLICY "Admins can update discount codes"
  ON discount_codes
  FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role = 'admin'
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role = 'admin'
    )
  );

-- Policy: Admins can delete discount codes
CREATE POLICY "Admins can delete discount codes"
  ON discount_codes
  FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
      AND profiles.role = 'admin'
    )
  );

-- Create function to validate and apply discount
CREATE OR REPLACE FUNCTION validate_discount_code(
  code_text TEXT,
  order_total NUMERIC
)
RETURNS TABLE(
  valid BOOLEAN,
  discount_amount NUMERIC,
  message TEXT
) AS $$
DECLARE
  discount_record RECORD;
  calculated_discount NUMERIC;
BEGIN
  -- Find the discount code
  SELECT * INTO discount_record
  FROM discount_codes
  WHERE code = code_text
  AND active = true
  AND (expires_at IS NULL OR expires_at > now())
  AND (max_uses IS NULL OR used_count < max_uses);

  -- Check if code exists and is valid
  IF discount_record IS NULL THEN
    RETURN QUERY SELECT false, 0::NUMERIC, 'Invalid or expired discount code'::TEXT;
    RETURN;
  END IF;

  -- Check minimum purchase requirement
  IF discount_record.min_purchase > 0 AND order_total < discount_record.min_purchase THEN
    RETURN QUERY SELECT 
      false, 
      0::NUMERIC, 
      'Order total must be at least Rs. ' || discount_record.min_purchase::TEXT;
    RETURN;
  END IF;

  -- Calculate discount
  IF discount_record.discount_type = 'percentage' THEN
    calculated_discount := (order_total * discount_record.discount_value / 100);
  ELSE
    calculated_discount := discount_record.discount_value;
  END IF;

  -- Ensure discount doesn't exceed order total
  IF calculated_discount > order_total THEN
    calculated_discount := order_total;
  END IF;

  RETURN QUERY SELECT true, calculated_discount, 'Discount applied successfully'::TEXT;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Create function to increment discount usage
CREATE OR REPLACE FUNCTION increment_discount_usage(code_text TEXT)
RETURNS VOID AS $$
BEGIN
  UPDATE discount_codes
  SET used_count = used_count + 1
  WHERE code = code_text;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
