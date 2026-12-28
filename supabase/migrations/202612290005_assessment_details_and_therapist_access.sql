-- Add optional structured clinical interpretation payload to assessment_results
-- and grant active psychologists strictly scoped read-only access to assessment
-- results belonging exclusively to clients who have a non-canceled appointment with them.

ALTER TABLE public.assessment_results
  ADD COLUMN IF NOT EXISTS details jsonb;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conname = 'assessment_results_details_size_check'
      AND conrelid = 'public.assessment_results'::regclass
  ) THEN
    ALTER TABLE public.assessment_results
      ADD CONSTRAINT assessment_results_details_size_check
      CHECK (details IS NULL OR pg_column_size(details) <= 32768);
  END IF;
END $$;

CREATE INDEX IF NOT EXISTS idx_assessment_results_user_completed
  ON public.assessment_results (user_id, completed_at DESC);

CREATE OR REPLACE FUNCTION public.therapist_client_assessments(p_client_id uuid DEFAULT NULL)
RETURNS TABLE (
  id uuid,
  client_id uuid,
  test_type text,
  result text,
  details jsonb,
  completed_at timestamptz
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT
    ar.id,
    ar.user_id AS client_id,
    ar.test_type,
    ar.result,
    ar.details,
    ar.completed_at
  FROM public.assessment_results ar
  WHERE auth.uid() IS NOT NULL
    AND EXISTS (
      SELECT 1
      FROM public.psychologists p
      WHERE p.id = auth.uid()
        AND p.status = 'active'
    )
    AND (p_client_id IS NULL OR ar.user_id = p_client_id)
    AND EXISTS (
      SELECT 1
      FROM public.appointment_slots s
      WHERE s.psychologist_id = auth.uid()
        AND s.client_id = ar.user_id
        AND s.status IN ('confirmed', 'pending', 'completed')
    )
  ORDER BY ar.completed_at DESC;
$$;

REVOKE ALL ON FUNCTION public.therapist_client_assessments(uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.therapist_client_assessments(uuid) TO authenticated;
