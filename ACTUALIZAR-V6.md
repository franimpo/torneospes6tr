# PES 6 TR — Actualización v6 (cuatro funcionalidades)

Esta actualización **sí requiere una migración SQL y reemplazar la Edge Function**. No modifica tus credenciales de Netlify ni cambia la contraseña que ya usás. Los torneos y resultados existentes se conservan.

## Antes de empezar

**Recomendado:** exportá una copia de seguridad desde Supabase antes de ejecutar migraciones, especialmente si ya hay torneos jugados. No vuelvas a ejecutar `001_schema.sql`.

### Paso 1 — SQL Editor de Supabase

1. En Supabase, entrá al proyecto y abrí **SQL Editor → New query**.
2. En tu computadora, abrí `supabase/migrations/003_players_and_unplayed_draw.sql`.
3. Copiá todo su contenido, pegalo en SQL Editor y presioná **Run**.
4. Debe indicar `Success. No rows returned`.

**Esta migración:**
- Crea `players`, el registro persistente de jugadores.
- Vincula los participantes anteriores por nombre normalizado (ignora diferencias de mayúsculas/minúsculas y espacios extremos). Si dos personas distintas tenían exactamente el mismo nombre, se les asignará el mismo perfil: en ese caso conviene revisar los nombres **antes** de migrar.
- Agrega el estado `no_points_draw` a `matches`; mantiene los partidos jugados y pendientes ya existentes.
- Da lectura pública a los perfiles, pero únicamente la Edge Function puede escribir.

No es necesario ejecutar `002_points_deduction.sql` para esta versión. Las sanciones manuales siguen pendientes.

### Paso 2 — Supabase Edge Functions

1. Abrí **Supabase → Edge Functions → manage → Code**.
2. Reemplazá el código de la función por `supabase/functions/manage/index.ts` de este ZIP.
3. Publicá los cambios con **Deploy / Deploy updates**.
4. Conservá **Verify JWT desactivado**, y el secret `EDIT_PASSWORD` con el valor que configuraste previamente.

### Paso 3 — GitHub y Netlify

1. En el repositorio que ya usa Netlify, reemplazá:
   - `src/main.jsx`
   - `src/style.css`
2. Subí ambos archivos y hacé **Commit changes**.
3. Netlify desplegará la versión automáticamente. No hace falta tocar las variables de entorno ni subir el SQL a Netlify.

Si preferís subir el proyecto completo, este ZIP incluye todo. No subas un archivo `.env` con credenciales privadas.

### Paso 4 — Comprobación rápida

1. Entrá a un torneo existente y comprobá que la tabla y los partidos sigan iguales.
2. Entrá a Fixture: debe abrirse la primera fecha pendiente, o la última si no quedan partidos por jugar.
3. Editá un encuentro y elegí **No disputado · 0 puntos para ambos**. La tabla no debe sumar PJ, PE ni puntos por ese encuentro; el fixture lo mostrará como cerrado.
4. Abrí **Evolución**, seleccioná y compará jugadores con resultados cargados.
5. Abrí **Historial** para ver participaciones anteriores.
6. Creá un torneo nuevo: en **Participantes** podés elegir un jugador guardado y asignarle un equipo distinto.

## Detalles de funcionamiento

- **Empate sin puntos:** el encuentro queda cerrado sin goles ni estadísticas; puede revertirse a pendiente o convertirse en un resultado normal.
- **Evolución:** recalcula las posiciones a partir de los partidos ya registrados para cada fecha; si no terminó la fecha, muestra posiciones provisorias.
- **Jugadores:** la identidad permanece en `players`, mientras que el equipo y las estadísticas pertenecen a cada participación. Los nombres de jugadores existentes quedan fijos al editar una inscripción para evitar modificar su identidad histórica accidentalmente. Podés editar el equipo.
- **Historial:** las victorias/derrotas y los goles se reconstruyen desde los partidos almacenados. Los primeros puestos se cuentan como títulos solamente cuando el torneo figura como finalizado.
- **Partidos y puntos:** una igualdad normal (por ejemplo, 1-1) sigue sumando un punto por equipo. La opción administrativa no suma ningún punto ni estadística.

## Estado de las pruebas

Se validó la sintaxis JSX y TypeScript con el parser de TypeScript. No fue posible completar `npm install` y `npm run build` en este entorno, ni hacer una prueba conectada a tu Supabase. Revisá el log de Netlify después del commit y probá las acciones en un torneo de prueba.
