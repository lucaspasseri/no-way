-- Additive, repeatable installation. Does not change the canonical question bank.
CREATE TABLE IF NOT EXISTS public.question_lab_packs (
  id uuid PRIMARY KEY,
  owner_hash text NOT NULL,
  config jsonb NOT NULL,
  data jsonb NOT NULL,
  created_at timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
  expires_at timestamptz NOT NULL DEFAULT (CURRENT_TIMESTAMP + interval '24 hours')
);
CREATE INDEX IF NOT EXISTS question_lab_owner_created_idx ON public.question_lab_packs(owner_hash, created_at);
CREATE INDEX IF NOT EXISTS question_lab_created_idx ON public.question_lab_packs(created_at);

-- Private generation memory has its own expiry and contains compact fact labels.
CREATE TABLE IF NOT EXISTS public.question_lab_topic_memory (
  owner_hash text NOT NULL,
  topic_key text NOT NULL,
  facts text[] NOT NULL CHECK (cardinality(facts) <= 64),
  expires_at timestamptz NOT NULL,
  PRIMARY KEY (owner_hash, topic_key)
);
CREATE INDEX IF NOT EXISTS question_lab_memory_expiry_idx ON public.question_lab_topic_memory(expires_at);
REVOKE ALL ON public.question_lab_topic_memory FROM PUBLIC;
ALTER TABLE public.question_lab_topic_memory ENABLE ROW LEVEL SECURITY;
