BEGIN;

CREATE TABLE IF NOT EXISTS public.prediction_runs (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  reference_date date NOT NULL,
  model_version varchar(50) NOT NULL,
  generated_at timestamptz NOT NULL DEFAULT now(),
  is_simulated boolean NOT NULL DEFAULT false,
  observed_through date
);

ALTER TABLE public.return_predictions ADD COLUMN IF NOT EXISTS run_id bigint REFERENCES public.prediction_runs(id);
ALTER TABLE public.return_predictions ADD COLUMN IF NOT EXISTS features_snapshot jsonb;

-- Preserve pre-existing scores as one historical snapshot per reference date and model.
CREATE TEMP TABLE legacy_prediction_groups ON COMMIT DROP AS
SELECT reference_date, model_version, MAX(COALESCE(completed_at,created_at)) AS generated_at, COALESCE(bool_or(is_simulated),false) AS is_simulated
FROM public.return_predictions
WHERE run_id IS NULL GROUP BY reference_date, model_version;

INSERT INTO public.prediction_runs(reference_date, model_version, generated_at, is_simulated)
SELECT * FROM legacy_prediction_groups;

UPDATE public.return_predictions r SET run_id=run.id,
  features_snapshot=jsonb_build_object('distinct_visit_count',f.distinct_visit_count,
    'days_since_last_visit',f.days_since_last_visit,'median_visit_interval_days',f.median_visit_interval_days,
    'data_sufficient',f.data_sufficient)
FROM public.prediction_runs run JOIN legacy_prediction_groups legacy
  ON legacy.reference_date=run.reference_date AND legacy.model_version=run.model_version AND legacy.generated_at=run.generated_at,
  public.patient_features f
WHERE r.run_id IS NULL AND r.reference_date=run.reference_date AND r.model_version=run.model_version AND r.feature_id=f.id;

-- The former unique index would overwrite the score when a batch is refreshed.
ALTER TABLE public.return_predictions DROP CONSTRAINT IF EXISTS uq_patient_prediction;
DROP INDEX IF EXISTS public.return_predictions_unique_version;
CREATE UNIQUE INDEX IF NOT EXISTS return_predictions_run_patient ON public.return_predictions(run_id,patient_id);
CREATE UNIQUE INDEX IF NOT EXISTS return_predictions_legacy_version
  ON public.return_predictions(patient_id,reference_date,model_version) WHERE run_id IS NULL;

-- Preserve the historical cohort, including patients without a calculated score.
INSERT INTO public.return_predictions(patient_id,feature_id,model_version,reference_date,
  prediction_window_days,data_sufficient,prediction_status,prediction_reason,is_simulated,completed_at,run_id,features_snapshot)
SELECT f.patient_id,f.id,run.model_version,run.reference_date,30,f.data_sufficient,
  CASE WHEN f.data_sufficient THEN 'processing' ELSE 'success' END,
  CASE WHEN f.data_sufficient THEN 'Belum dihitung' ELSE 'Riwayat kurang dari tiga tanggal kunjungan berbeda.' END,
  run.is_simulated,run.generated_at,run.id,
  jsonb_build_object('distinct_visit_count',f.distinct_visit_count,'days_since_last_visit',f.days_since_last_visit,
    'median_visit_interval_days',f.median_visit_interval_days,'data_sufficient',f.data_sufficient)
FROM public.prediction_runs run JOIN legacy_prediction_groups legacy ON legacy.reference_date=run.reference_date AND legacy.model_version=run.model_version AND legacy.generated_at=run.generated_at
JOIN public.patient_features f ON f.reference_date=run.reference_date
WHERE NOT EXISTS(SELECT 1 FROM public.return_predictions r WHERE r.run_id=run.id AND r.patient_id=f.patient_id)
ON CONFLICT (run_id,patient_id) DO NOTHING;

WITH ranked AS (
  SELECT id,ROW_NUMBER() OVER(PARTITION BY run_id ORDER BY return_probability DESC,patient_id) AS position,
    COUNT(*) OVER(PARTITION BY run_id) AS n
  FROM public.return_predictions r
  WHERE prediction_status='success' AND return_probability IS NOT NULL AND EXISTS (
    SELECT 1 FROM public.prediction_runs run JOIN legacy_prediction_groups legacy
      ON legacy.reference_date=run.reference_date AND legacy.model_version=run.model_version AND legacy.generated_at=run.generated_at
    WHERE run.id=r.run_id
  )
)
UPDATE public.return_predictions r SET potential_customer=ranked.position<=ceil(ranked.n*0.10)
FROM ranked WHERE r.id=ranked.id;

INSERT INTO public.prediction_evaluations(prediction_id,actual_return,evaluation_status,target_start_date,target_end_date)
SELECT id,NULL,'pending',reference_date+1,reference_date+prediction_window_days
FROM public.return_predictions WHERE run_id IS NOT NULL AND prediction_status='success' AND return_probability IS NOT NULL
ON CONFLICT(prediction_id) DO NOTHING;

COMMIT;
