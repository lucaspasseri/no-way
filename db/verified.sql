BEGIN;
CREATE TABLE IF NOT EXISTS public.verified_packs (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(), owner_hash text NOT NULL,
 data jsonb NOT NULL, created_at timestamptz NOT NULL DEFAULT clock_timestamp(),
 expires_at timestamptz NOT NULL DEFAULT now()+interval '24 hours'
);
CREATE INDEX IF NOT EXISTS verified_recent ON public.verified_packs(owner_hash,created_at);
CREATE TABLE IF NOT EXISTS public.question_reports (
 id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
 pack_id uuid NOT NULL, question_id int NOT NULL, owner_hash text NOT NULL,
 fact_id text NOT NULL, context jsonb NOT NULL, feedback jsonb NOT NULL,
 created_at timestamptz NOT NULL DEFAULT now(),
 status text NOT NULL DEFAULT 'pending' CHECK(status IN ('pending','resolved','dismissed')),
 UNIQUE(pack_id,question_id)
);
CREATE INDEX IF NOT EXISTS reports_recent ON public.question_reports(created_at);
REVOKE ALL ON public.verified_packs, public.question_reports FROM PUBLIC;
ALTER TABLE public.verified_packs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.question_reports ENABLE ROW LEVEL SECURITY;
COMMIT;
