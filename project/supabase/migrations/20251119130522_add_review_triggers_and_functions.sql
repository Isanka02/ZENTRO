/*
  # Add Review Triggers and Functions

  1. Functions
    - `update_product_ratings()` - Recalculates average rating and review count for a product
    
  2. Triggers
    - After insert on `product_reviews` - Updates product ratings
    - After update on `product_reviews` - Updates product ratings
    - After delete on `product_reviews` - Updates product ratings
    
  3. Purpose
    - Automatically maintain accurate average_rating and review_count on products table
    - Keep data synchronized when reviews are added, updated, or deleted
*/

CREATE OR REPLACE FUNCTION update_product_ratings()
RETURNS TRIGGER AS $$
BEGIN
  UPDATE products
  SET 
    average_rating = COALESCE(
      (SELECT AVG(rating)::numeric(3,2) FROM product_reviews WHERE product_id = COALESCE(NEW.product_id, OLD.product_id)),
      0
    ),
    review_count = COALESCE(
      (SELECT COUNT(*) FROM product_reviews WHERE product_id = COALESCE(NEW.product_id, OLD.product_id)),
      0
    )
  WHERE id = COALESCE(NEW.product_id, OLD.product_id);
  
  RETURN COALESCE(NEW, OLD);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS update_product_ratings_on_insert ON product_reviews;
CREATE TRIGGER update_product_ratings_on_insert
  AFTER INSERT ON product_reviews
  FOR EACH ROW
  EXECUTE FUNCTION update_product_ratings();

DROP TRIGGER IF EXISTS update_product_ratings_on_update ON product_reviews;
CREATE TRIGGER update_product_ratings_on_update
  AFTER UPDATE ON product_reviews
  FOR EACH ROW
  EXECUTE FUNCTION update_product_ratings();

DROP TRIGGER IF EXISTS update_product_ratings_on_delete ON product_reviews;
CREATE TRIGGER update_product_ratings_on_delete
  AFTER DELETE ON product_reviews
  FOR EACH ROW
  EXECUTE FUNCTION update_product_ratings();
