
ALTER TABLE public.sales ADD COLUMN IF NOT EXISTS daily_customer_no integer;
ALTER TABLE public.sales ADD COLUMN IF NOT EXISTS sale_date date NOT NULL DEFAULT CURRENT_DATE;

CREATE INDEX IF NOT EXISTS sales_sale_date_idx ON public.sales (sale_date);
CREATE UNIQUE INDEX IF NOT EXISTS sales_daily_customer_no_unique ON public.sales (sale_date, daily_customer_no);

CREATE OR REPLACE FUNCTION public.assign_daily_customer_no()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $$
DECLARE
  next_no integer;
BEGIN
  IF NEW.sale_date IS NULL THEN
    NEW.sale_date := CURRENT_DATE;
  END IF;
  IF NEW.daily_customer_no IS NULL THEN
    SELECT COALESCE(MAX(daily_customer_no), 0) + 1
      INTO next_no
      FROM public.sales
     WHERE sale_date = NEW.sale_date;
    NEW.daily_customer_no := next_no;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS sales_assign_daily_no ON public.sales;
CREATE TRIGGER sales_assign_daily_no
BEFORE INSERT ON public.sales
FOR EACH ROW EXECUTE FUNCTION public.assign_daily_customer_no();

-- Backfill existing rows
WITH ordered AS (
  SELECT id, ROW_NUMBER() OVER (PARTITION BY sale_date ORDER BY created_at, invoice_no) AS rn
  FROM public.sales
  WHERE daily_customer_no IS NULL
)
UPDATE public.sales s SET daily_customer_no = o.rn
FROM ordered o WHERE s.id = o.id;
