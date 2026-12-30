-- PES 6 TR v9: cantidad de clasificados a playoffs por torneo.
-- No modifica los partidos, resultados ni participantes existentes.
ALTER TABLE public.tournaments ADD COLUMN IF NOT EXISTS playoff_spots integer NOT NULL DEFAULT 0;
ALTER TABLE public.tournaments DROP CONSTRAINT IF EXISTS tournaments_playoff_spots_range;
ALTER TABLE public.tournaments ADD CONSTRAINT tournaments_playoff_spots_range CHECK (playoff_spots BETWEEN 0 AND max_participants);


-- Finalistas y resultado de la final, independientes del fixture regular.
ALTER TABLE public.tournaments ADD COLUMN IF NOT EXISTS finalist_a_id uuid REFERENCES public.participants(id) ON DELETE SET NULL;
ALTER TABLE public.tournaments ADD COLUMN IF NOT EXISTS finalist_b_id uuid REFERENCES public.participants(id) ON DELETE SET NULL;
ALTER TABLE public.tournaments ADD COLUMN IF NOT EXISTS finalist_a_score integer;
ALTER TABLE public.tournaments ADD COLUMN IF NOT EXISTS finalist_b_score integer;
ALTER TABLE public.tournaments DROP CONSTRAINT IF EXISTS tournaments_finalists_check;
ALTER TABLE public.tournaments ADD CONSTRAINT tournaments_finalists_check CHECK (
 (finalist_a_id IS NULL AND finalist_b_id IS NULL AND finalist_a_score IS NULL AND finalist_b_score IS NULL)
 OR (
   finalist_a_id IS NOT NULL AND finalist_b_id IS NOT NULL AND finalist_a_id <> finalist_b_id
   AND ((finalist_a_score IS NULL AND finalist_b_score IS NULL)
     OR (finalist_a_score BETWEEN 0 AND 99 AND finalist_b_score BETWEEN 0 AND 99 AND finalist_a_score <> finalist_b_score))
 )
);
