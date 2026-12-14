-- PES 6 TR v6. Ejecutar UNA VEZ, después de 001_schema.sql.
-- No borra torneos, participantes ni resultados.
BEGIN;

-- Protección: no fusionar automáticamente dos inscripciones del MISMO torneo
-- si difieren únicamente por mayúsculas o espacios.
DO $$ BEGIN
  IF EXISTS (
    SELECT 1 FROM public.participants
    GROUP BY tournament_id, lower(btrim(player_name)) HAVING count(*) > 1
  ) THEN
    RAISE EXCEPTION 'Hay participantes con nombres equivalentes en un mismo torneo. Revisalos antes de migrar.';
  END IF;
END $$;


CREATE TABLE IF NOT EXISTS public.players (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL CHECK (char_length(btrim(name)) BETWEEN 1 AND 80),
  name_key text GENERATED ALWAYS AS (lower(btrim(name))) STORED UNIQUE,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- Reutiliza un perfil para variantes de mayúsculas/minúsculas del mismo nombre.
INSERT INTO public.players (name)
SELECT DISTINCT ON (lower(btrim(player_name))) btrim(player_name)
FROM public.participants
WHERE btrim(player_name) <> ''
ORDER BY lower(btrim(player_name)), created_at, id
ON CONFLICT (name_key) DO NOTHING;

ALTER TABLE public.participants ADD COLUMN IF NOT EXISTS player_id uuid REFERENCES public.players(id) ON DELETE RESTRICT;
UPDATE public.participants p
SET player_id = pl.id
FROM public.players pl
WHERE p.player_id IS NULL AND lower(btrim(p.player_name)) = pl.name_key;

-- Verifica que la migración haya vinculado todos los registros anteriores.
DO $$ BEGIN
  IF EXISTS (SELECT 1 FROM public.participants WHERE player_id IS NULL) THEN
    RAISE EXCEPTION 'Hay participantes sin perfil: se canceló la migración sin modificar datos';
  END IF;
END $$;
ALTER TABLE public.participants ALTER COLUMN player_id SET NOT NULL;
CREATE INDEX IF NOT EXISTS ix_participants_player_id ON public.participants(player_id);
CREATE UNIQUE INDEX IF NOT EXISTS ux_participants_tournament_player ON public.participants(tournament_id, player_id);

ALTER TABLE public.matches ADD COLUMN IF NOT EXISTS result_status text NOT NULL DEFAULT 'pending'
  CHECK (result_status IN ('pending','played','no_points_draw'));
-- Los partidos con resultado previo son partidos disputados; los demás siguen pendientes.
UPDATE public.matches SET result_status = 'played'
WHERE home_score IS NOT NULL AND away_score IS NOT NULL AND result_status = 'pending';

ALTER TABLE public.players ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS public_read_players ON public.players;
CREATE POLICY public_read_players ON public.players FOR SELECT TO anon, authenticated USING (true);
REVOKE INSERT, UPDATE, DELETE, TRUNCATE ON public.players FROM anon, authenticated;
GRANT SELECT ON public.players TO anon, authenticated;

COMMIT;
