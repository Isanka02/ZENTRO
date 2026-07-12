/*
  # Add Seller Policies and Missing Column to Products Table

  1. Changes
    - Add seller_id column to products table if it doesn't exist
    - Create INSERT policy for sellers to add products
    - Create UPDATE policy for sellers to edit their own products
    - Create DELETE policy for sellers to delete their own products
  
  2. Security
    - Sellers can only manage their own products
    - Public read access remains unchanged
*/

-- Add seller_id column if it doesn't exist
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'products' AND column_name = 'seller_id'
  ) THEN
    ALTER TABLE products ADD COLUMN seller_id uuid REFERENCES auth.users(id);
  END IF;
END $$;

-- Create index for better query performance
CREATE INDEX IF NOT EXISTS idx_products_seller_id ON products(seller_id);

-- Drop existing policies to recreate them
DROP POLICY IF EXISTS "Sellers can insert their own products" ON products;
DROP POLICY IF EXISTS "Sellers can update their own products" ON products;
DROP POLICY IF EXISTS "Sellers can delete their own products" ON products;

-- Allow sellers to insert products
CREATE POLICY "Sellers can insert their own products"
  ON products FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = seller_id);

-- Allow sellers to update their own products
CREATE POLICY "Sellers can update their own products"
  ON products FOR UPDATE
  TO authenticated
  USING (auth.uid() = seller_id)
  WITH CHECK (auth.uid() = seller_id);

-- Allow sellers to delete their own products
CREATE POLICY "Sellers can delete their own products"
  ON products FOR DELETE
  TO authenticated
  USING (auth.uid() = seller_id);