# PES 6 TR v8 — Partidos por jugador en el torneo

## Qué agrega
- Desde **Posiciones**, clic en el nombre de un participante para ver sus partidos de **ese torneo**.
- Muestra rival, equipo, fecha, marcador o pendiente, y fecha libre cuando corresponda.
- Si está habilitada la edición con la clave compartida, el botón **Editar** abre el mismo editor de resultados que el fixture general.
- Incluye acceso al **Historial completo** del jugador, y botón para volver a posiciones.
- El fixture general permanece sin cambios.

## Actualización si ya tenés v7
1. En GitHub Desktop elegí la rama `develop` (no `main`).
2. Reemplazá `src/main.jsx` y `src/style.css` con los del ZIP de actualización.
3. Hacé commit y **Push origin**.
4. Abrí el despliegue `develop` en Netlify para comprobar la función.

**No requiere SQL ni modificar la Edge Function.** Los datos de torneos y partidos permanecen en Supabase.

## Si la rama aún tiene v5 o v6
No reemplaces solo estos archivos: esta actualización está basada en v7, que contiene las funciones de perfiles e historial. Instalá el proyecto completo v8 en `develop` y configurá primero las migraciones y la Edge Function de v7 correspondientes. No ejecutes migraciones sobre la base de producción para probar: usá Supabase de desarrollo.

## Verificaciones sugeridas
1. Abrí un torneo existente y tocá un jugador en Posiciones.
2. Comprobá que aparecen únicamente sus partidos, y que la fecha libre se muestra cuando corresponda.
3. Habilitá edición con tu contraseña y corregí un resultado **en la base de desarrollo**, verificando que la tabla y el fixture se actualicen.
4. Volvé a Posiciones y luego al Fixture general.

## Estado de comprobación
Sintaxis JSX revisada con TypeScript parser (sin errores). No fue posible completar la instalación de dependencias y compilación de Vite en este entorno; revisar el build de Netlify en `develop`.
