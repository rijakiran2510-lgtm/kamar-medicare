
CREATE OR REPLACE FUNCTION public.decrement_stock_on_sale()
RETURNS trigger
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = public
AS $$
BEGIN
  IF NEW.medicine_id IS NOT NULL THEN
    UPDATE public.medicines
       SET stock = GREATEST(stock - NEW.quantity, 0)
     WHERE id = NEW.medicine_id;
  END IF;
  RETURN NEW;
END;
$$;
