-- Actualización v5: ejecutar en el SQL Editor del proyecto existente.
-- Conserva todos los torneos, jugadores y resultados.
alter table public.participants
  add column if not exists points_deducted integer not null default 0;

alter table public.participants
  drop constraint if exists participants_points_deducted_range;
alter table public.participants
  add constraint participants_points_deducted_range check (points_deducted between 0 and 999);
