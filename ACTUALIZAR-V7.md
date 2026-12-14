# PES 6 TR v7 — actualización sin perder los resultados anteriores

Esta versión implementa jugadores reutilizables con equipo distinto en cada torneo, gráfico de evolución, perfil individual e historial de enfrentamientos. Incluye también las funciones de v6 (fecha pendiente y cierre administrativo sin puntos).

## Importante: el primer torneo NO se reemplaza ni se vuelve a crear
Los datos guardados actualmente permanecen en Supabase. **No vuelvas a ejecutar `001_schema.sql`. No borres tablas ni torneos.** La actualización SQL es incremental y transaccional. Esta entrega no incluye datos reales de tu Supabase, así que no puedo garantizar el resultado sin una prueba en tu proyecto. Exportá previamente tablas y resultados.

## Paso 1. Hacé un respaldo en Supabase
En Table Editor exportá como CSV las tablas **tournaments**, **participants** y **matches** (incluida la primera edición). Guardá los tres CSV fuera del repositorio. Si tenés posibilidad de hacer backup completo del proyecto, mejor.

## Paso 2. Control previo
En SQL Editor ejecutá el archivo `supabase/VERIFICAR_DATOS.sql`. Anotá los 5 números devueltos. Esto **solo consulta**, no altera datos.

## Paso 3. SQL (una sola vez)
- Si todavía no ejecutaste la migración de v6, ejecutá `supabase/migrations/003_players_and_unplayed_draw.sql` en SQL Editor.
- Si **ya** ejecutaste la migración v6, no hace falta repetirla: el perfil persistente y el estado de partido ya están creados. La v7 no incorpora columnas adicionales.
- Si aparece error, no sigas con los siguientes pasos: la transacción debe revertirse completa. Compartí el mensaje de error, sin credenciales.

## Paso 4. Función de Supabase
Reemplazá el código de `Edge Functions > manage` por `supabase/functions/manage/index.ts` y publicalo. Mantené el secret `EDIT_PASSWORD` existente y la configuración de Verify JWT que ya utilizabas.

## Paso 5. GitHub
Subí/reemplazá `src/main.jsx`, `src/style.css` (y, si todavía no existe, `netlify.toml`). Netlify desplegará la app. No hace falta cambiar las variables de Netlify.

## Paso 6. Control posterior
Volvé a ejecutar `supabase/VERIFICAR_DATOS.sql`: **los cinco números deben coincidir exactamente** con los anotados en el paso 2. Verificá también visualmente el resultado de 2 o 3 encuentros y la tabla del primer torneo.

## Cómo usar
- Nuevo torneo > Participantes: elegí una persona guardada y asignale el equipo/selección sorteado para ese torneo.
- Evolución: elegí qué curvas comparar; 1.º puesto aparece arriba.
- Perfiles: elegí un jugador (o hacé clic en su nombre en la tabla) para ver estadísticas y equipos usados.
- Cara a cara: elegí dos jugadores para ver victorias, empates, derrotas y todos los marcadores históricos. Partidos pendientes y cierres sin puntos quedan excluidos.

## Atención con los nombres repetidos
La migración vincula a un mismo perfil nombres iguales ignorando mayúsculas y espacios al principio/final. Si en diferentes ediciones dos personas distintas figuraban con el mismo nombre, se fusionarán: antes de migrar, corregí esa ambigüedad en la base o consultame para diseñar un mapeo individual por ID. Si el mismo torneo tiene dos nombres equivalentes, la migración se cancela antes de modificar datos.

## Alcance de pruebas
Los cambios no fueron ejecutados contra tu Supabase real. Publicá recién después de respaldar las tablas. Las claves secretas nunca deben subirse a GitHub.
