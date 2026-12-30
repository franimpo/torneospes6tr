# PES 6 TR v9 · Solo rama test

## Incluye
- Tabla de posiciones compacta (PTS, PJ, DG), con botón para desplegar columnas completas.
- Cantidad configurable de clasificados a playoffs **solo visual**, resaltados en tabla general, sin generar cruces.
- Vista de partidos de un jugador: pendientes primero (azul), victorias verde, empates amarillo, derrotas rojo. Empates administrativos neutros.
- Perfiles históricos con igual criterio de colores.
- Final independiente y opcional: elegí dos participantes y cargá el resultado de la final, sin afectar fixture ni clasificación.

## Pasos para probar sin tocar producción
1. Copiá `src/main.jsx` y `src/style.css` a la rama `test` del repositorio.
2. En **Supabase pes6-tr-dev**, ejecutá **solo** `supabase/migrations/004_playoff_spots.sql` (una vez). No vuelvas a ejecutar 001–003.
3. En **Supabase pes6-tr-dev → Edge Functions → manage**, reemplazá el archivo con `supabase/functions/manage/index.ts`, publicá y dejá Verify JWT desactivado, como estaba.
4. Hacé Commit + Push de `test` desde GitHub Desktop. Netlify publicará la versión de prueba.
5. Probá en `https://test--pes6tr.netlify.app/`: editar número de clasificados, marcar puestos, elegir finalistas, cargar resultado y editar resultados de jugadores.

**No ejecutar esta migración ni desplegar esta función en producción hasta aprobar las pruebas.**

Los datos existentes no se borran. Las columnas nuevas tienen valores por defecto o son opcionales.
