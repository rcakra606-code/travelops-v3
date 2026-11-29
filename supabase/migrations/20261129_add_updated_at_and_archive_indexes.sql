-- Idempotent migration adding updated_at columns + automatic triggers + archive indexes
-- across core operational tables for optimistic concurrency & faster year-scoped queries.

CREATE OR REPLACE FUNCTION public.touch_travelops_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DO $$
DECLARE
  tbl TEXT;
BEGIN
  FOREACH tbl IN ARRAY ARRAY[
    'travelops_tours',
    'travelops_documents',
    'travelops_hotels',
    'travelops_cruises',
    'travelops_telecoms'
  ]
  LOOP
    EXECUTE format(
      'ALTER TABLE public.%I ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ DEFAULT NOW();',
      tbl
    );
    EXECUTE format(
      'DROP TRIGGER IF EXISTS trg_%I_updated_at ON public.%I;',
      tbl,
      tbl
    );
    EXECUTE format(
      'CREATE TRIGGER trg_%I_updated_at BEFORE UPDATE ON public.%I FOR EACH ROW EXECUTE FUNCTION public.touch_travelops_updated_at();',
      tbl,
      tbl
    );
  END LOOP;
END $$;

CREATE INDEX IF NOT EXISTS idx_tours_departure_created ON public.travelops_tours (departure_date DESC, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_documents_receive_created ON public.travelops_documents (receive_date DESC, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_hotels_checkin_created ON public.travelops_hotels (check_in DESC, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_cruises_sailing_created ON public.travelops_cruises (sailing_start DESC, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_telecoms_mulai_created ON public.travelops_telecoms (tanggal_mulai DESC, created_at DESC);
