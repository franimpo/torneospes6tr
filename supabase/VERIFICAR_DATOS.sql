-- Solo lectura: ejecutar ANTES y DESPUÉS de la actualización y comparar valores.
SELECT (SELECT count(*) FROM public.tournaments) AS torneos,
       (SELECT count(*) FROM public.participants) AS inscripciones,
       (SELECT count(*) FROM public.matches) AS partidos,
       (SELECT count(*) FROM public.matches WHERE home_score IS NOT NULL AND away_score IS NOT NULL) AS marcadores_cargados,
       (SELECT coalesce(sum(home_score + away_score),0) FROM public.matches WHERE home_score IS NOT NULL AND away_score IS NOT NULL) AS goles_cargados;
