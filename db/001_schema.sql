CREATE TABLE snippets (
  id          serial PRIMARY KEY,
  external_id text NOT NULL,
  code        text NOT NULL,
  edited_code text,
  status      text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'assigned', 'submitted')),
  assigned_to text,
  created_at  timestamptz NOT NULL DEFAULT now()
);
