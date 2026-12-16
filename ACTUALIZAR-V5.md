# PES 6 TR — actualización v5

La actualización mantiene los datos y las credenciales existentes de Netlify/Supabase. **No ejecutes de nuevo 001_schema.sql**, usá solamente la migración nueva.

## Paso 1 — Supabase SQL Editor

1. Entrá a tu proyecto Supabase > SQL Editor > New query.
2. Abrí `supabase/migrations/002_points_deduction.sql` del ZIP, copiá y pegá el contenido.
3. Presioná Run. Debería aparecer `Success. No rows returned`.

Esto incorpora `points_deducted` a cada participante sin modificar los resultados previos.

## Paso 2 — Supabase Edge Functions

1. En Supabase > Edge Functions > `manage`, abrí el editor de código de la función.
2. Reemplazá el contenido completo con el de `supabase/functions/manage/index.ts` del ZIP.
3. Volvé a publicar con Deploy/Deploy updates.
4. Si es una función nueva, mantené **Verify JWT desactivado**. Si ya lo habías desactivado, dejalo igual.
5. La secret `EDIT_PASSWORD` sigue igual: no hace falta volver a crearla.

## Paso 3 — GitHub / Netlify

1. En el repositorio existente, reemplazá **`src/main.jsx` y `src/style.css`** por los del ZIP.
2. Hacé Commit changes.
3. Netlify compilará y desplegará la actualización automáticamente, usando las variables que ya configuraste.

El archivo `netlify.toml` actual ya incluye el rewrite necesario para las URLs `/torneo/UUID` (si usás uno distinto, asegurate de tener el rewrite de SPA hacia `/index.html`).

## Novedades

- **URL propia:** cada torneo se abre y comparte en `https://tu-sitio.netlify.app/torneo/UUID`. No es necesario migrar torneos existentes.
- **Resultado:** el modal muestra los nombres de los equipos y, debajo, los jugadores.
- **Fecha libre:** en el fixture de torneos impares aparece el jugador/equipo que descansa en esa fecha.
- **Tabla:** columnas `PTS`, `PJ`, `PG`, `PE`, `PP`, `GF`, `GC`, `DG` y `SAN`.
- **Sanciones:** con modo edición habilitado, pulsá el martillo en la tabla general para ajustar de 0 a 999 los puntos descontados a cada participante. El valor reemplaza al descuento anterior (no suma automáticamente). Poné 0 para quitarlo. El descuento se aplica solo a la tabla general, no a las tablas parciales de ida/vuelta, y no cambia marcadores.

## Notas

- Un fixture existente no se modifica ni se regenera.
- Si al publicar aparece un error por falta de columna `points_deducted`, ejecutá el Paso 1.
- Si la lectura funciona pero guardar sanciones devuelve "Acción no reconocida", repetí el Paso 2.
- Se mantienen todas las otras funciones y el diseño negro/rojo/blanco.
