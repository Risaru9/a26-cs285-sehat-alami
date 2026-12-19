ALTER TABLE public.users ADD COLUMN IF NOT EXISTS profile_email text;
ALTER TABLE public.users ADD COLUMN IF NOT EXISTS profile_phone text;
ALTER TABLE public.users ADD COLUMN IF NOT EXISTS timezone text DEFAULT 'WIB' NOT NULL;
ALTER TABLE public.users ADD COLUMN IF NOT EXISTS notifications boolean DEFAULT true NOT NULL;
ALTER TABLE public.users ADD COLUMN IF NOT EXISTS avatar_data text;
ALTER TABLE public.patients ADD COLUMN IF NOT EXISTS source_age integer;
ALTER TABLE public.bookings ADD COLUMN IF NOT EXISTS complaint text;
ALTER TABLE public.return_predictions ADD COLUMN IF NOT EXISTS is_simulated boolean;
CREATE UNIQUE INDEX IF NOT EXISTS return_predictions_unique_version
  ON public.return_predictions(patient_id, reference_date, model_version);
