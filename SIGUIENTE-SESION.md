# Dónde se quedó — video narrado de ERIDU

Lea esto al arrancar la sesión nueva. Es el relevo, no documentación.

## Lo único pendiente

**Narrar la presentación con DaVinci y grabarla en MP4.**

Todo lo demás está hecho, probado y desplegado.

## Qué hacer, en orden

1. **Compruebe que DaVinci cargó.** El servidor está en `.mcp.json` de la carpeta
   padre, bien formado (`https://mcp.davinci.ai/mcp`). Si no aparece, Irving lo
   autoriza con `/mcp`.

2. **Mire qué herramientas trae.** Si alguna genera voz a partir de texto y
   devuelve el audio, úsela. Si no, dígalo claro y quédese con lo que ya hay.

3. **Regenere las catorce pistas.** Los textos están en
   `public/narracion/guion.json`. Guárdelas como `00` … `13` en
   `public/narracion/`, en `.mp3` o `.wav` — la presentación acepta las dos.

   Pida **voz de español de México, adulta y serena**. El acento importa: el
   modelo habla con el de quien grabó la voz, y una voz que suena a doblaje
   resta en una demostración jurídica.

4. **Regenere el guion** para que los tiempos cuadren con la voz nueva. El
   bloque de Python que lo hace está en el historial; lee la duración de cada
   WAV y reescribe `guion-video.md`.

5. **Grabe el MP4.** No hay ffmpeg en la máquina. La vía es la barra de juego de
   Windows: abrir `http://localhost:3200/presentacion.html`, **F11**,
   **Win+Alt+R**, «Comenzar», esperar, **Win+Alt+R**. Queda en `Vídeos\Capturas`.
   Debe capturar **el audio del sistema**, no solo el micrófono.

   Irving tiene OBS Studio si quiere más control.

## Lo que ya está y no hay que rehacer

- **Doce módulos**, desplegados en https://eridu-hackaton88.vercel.app
  (jurado entra sin contraseña por `/jurado`). Repo público: `Mr-Lee88/eridu`.
- **Presentación cronometrada** en `public/presentacion.html`: lleva la app real
  dentro de un marco, avanza sola, opera la calculadora de suspensión en vivo y
  mide la duración de cada pista para armar los tiempos. Narrada hoy con Sabina
  (es-MX, voz de Windows): **2:52**. Funciona.
- **Accesibilidad corregida** tras el audit: el oro de los rótulos pasó a
  `--color-oro-texto` (#876d29, 4.52:1), anillo de foco devuelto a 11 campos,
  nombre accesible en dos campos, 45 colores sueltos llevados a tokens.

## Dos cosas que NO hay que romper

1. **Datos ficticios, siempre.** Se borró un PDF real de guías de Estafeta que
   se había colado en la base durante las pruebas. No vuelva a entrar material
   de trabajo de Irving: su propio CLAUDE.md lo prohíbe. Queda su archivo en el
   almacenamiento de Supabase, pendiente de borrar a mano desde el panel
   (Storage → `documentos` → `ocr/2026-12-11/` → el que empieza por `30324b19-`).

2. **Las afirmaciones sobre la competencia.** En el video se dice «busqué una
   herramienta que calculara la garantía y **no la encontré**», nunca «no
   existe». Sí existe software mexicano de gestión, de plazos y hasta IA para
   amparos; negarlo delante del jurado sería un error.

## Después del concurso

- Rotar la llave de OpenRouter (quedó escrita en el historial de la sesión).
- Borrar las cuentas de demostración o el proyecto de Supabase entero.
