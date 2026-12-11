# Guion del video — ERIDU

**2:51** · 14 escenas · narrado por Carlos Corella (DaVinci, es-MX)

Este archivo **sale de `public/narracion/guion.json`**, que es lo que la
presentación narra de verdad. Si cambia uno, se regenera el otro: no hay dos
versiones que puedan contradecirse.

Los tiempos son los reales, medidos sobre las pistas generadas.

---

## Cómo grabarlo

```powershell
start "" "http://localhost:3200/presentacion.html"
```

1. **F11** — pantalla completa.
2. **Win+Alt+R** — empieza a grabar (la barra de juego de Windows graba MP4).
3. **Comenzar**, y no toque nada.
4. **Win+Alt+R** otra vez al terminar. El archivo queda en `Vídeos\Capturas`.

Compruebe antes que la barra de juego capture **el audio del sistema**. Si solo
toma el micrófono, el video sale mudo.

---

## Las escenas

### 0:00 — El problema  ·  9.2s
*Pantalla:* Portada — el sello de ERIDU sobre fondo verde

> Un despacho de amparo chico trabaja así: los expedientes en carpetas, los plazos en la cabeza, y el cliente llamando cada semana para preguntar cómo va.

### 0:10 — El problema  ·  11.1s
*Pantalla:* Portada — el sello de ERIDU sobre fondo verde

> No es desorden: es que la herramienta que necesita no está. Y cuando la hay, le resuelve la agenda y la cobranza — pero lo que de verdad le quita el sueño a un amparista lo sigue haciendo a mano.

### 0:23 — Función principal  ·  9.7s
*Pantalla:* `/`

> ERIDU es un sistema de gestión para despachos de amparo que calcula, **con fundamento**, las dos cosas de las que depende el asunto: **el plazo** y **la garantía de la suspensión**.

### 0:34 — Expedientes y clientes  ·  6.8s
*Pantalla:* `/expedientes`

> Alrededor, once módulos más. Expedientes y clientes, con cada asunto ligado a quien lo trae.

### 0:43 — Agenda y vencimientos  ·  6.1s
*Pantalla:* `/agenda`

> Agenda con avisos, y una pantalla de próximos vencimientos que es lo primero que uno abre por la mañana.

### 0:50 — Jurisprudencia y tesis  ·  9.1s
*Pantalla:* `/knowledge`

> Jurisprudencia y tesis, buscables sobre el acervo de la Suprema Corte. Un despacho completo — pero el despacho completo ya lo ofrecen otros.

### 1:01 — La ventaja  ·  11.3s
*Pantalla:* `/suspension`

> Pongámonos en la escena. Llega un cliente: le clausuraron la obra. Su primera pregunta no es jurídica, es de dinero: «licenciado, ¿cuánto voy a tener que garantizar?»

### 1:14 — Suspensión · garantía  ·  12.9s
*Pantalla:* `/suspension` · escribe el monto base

> En la mayoría de los despachos esa respuesta tarda. Hay que buscar la tesis, ubicar el INPC y la TIIE del día, y hacer la operación a mano. **El despacho que usa ERIDU contesta en la primera entrevista.**

### 1:29 — Suspensión · garantía  ·  15.2s
*Pantalla:* `/suspension` · escribe INPC y TIIE, aparece la garantía

> El Pleno de la Corte, en la jurisprudencia 71 de 2014, ya dijo cómo: los daños con la inflación del periodo, los perjuicios con la tasa interbancaria a veintiocho días. Dos parámetros distintos, y confundirlos cambia el resultado.

### 1:45 — Suspensión · garantía  ·  10.1s
*Pantalla:* `/suspension` · baja a las operaciones

> No es solo el número: es la operación completa, lista para asentarla, y la tesis con enlace para comprobarla. En cifra y en letra, como va en el escrito.

### 1:57 — Incidente de suspensión  ·  12.0s
*Pantalla:* `/suspension` · baja a «lo que no resuelve»

> El incidente se trata como lo que es: cuaderno aparte, con sus plazos. Y ERIDU **dice lo que no sabe**: aquí están las contradicciones que encontré entre fuentes, y los criterios que aún no verifico.

### 2:11 — Lectura de documentos  ·  12.8s
*Pantalla:* `/ocr/fb508c36-e9c6-45ac-a848-57ed7bbd1d1c`

> La inteligencia artificial lee el oficio y extrae los datos. Pero el modelo **nunca califica su propia confianza**: devuelve el dato y la cita literal de dónde lo sacó, y ERIDU comprueba que esa cita exista en el texto.

### 2:25 — Seguridad y auditoría  ·  11.7s
*Pantalla:* `/seguridad`

> Nada entra al expediente sin que una persona lo apruebe, con su nombre y la hora. Y el cliente solo ve lo suyo — no porque la pantalla se lo esconda, sino porque la base de datos no se lo entrega.

### 2:38 — Cierre  ·  10.7s
*Pantalla:* Portada — el sello de ERIDU sobre fondo verde

> ERIDU no sustituye al abogado. Cuenta el plazo y enseña la regla; calcula la garantía y enseña la operación. **La certeza del derecho, desde sus fundamentos.**

---

## Si alguien del jurado pregunta por la competencia

**Sí existe** software mexicano de gestión para despachos, cómputo de plazos
con el calendario federal, e incluso IA que redacta amparos. Reconózcalo: es lo
que hace creíble lo siguiente.

**No encontré ninguna** herramienta que calcule la garantía de la suspensión
conforme a P./J. 71/2014, ni que trate el incidente como cuaderno aparte.

Diga **«no la encontré»**, nunca «no existe». Es lo que se verificó y es
defendible. Si alguien conoce una, la respuesta fuerte es: *«me gustaría verla»*.

## Antes de grabar

- [ ] Entrar por `/jurado` (que no se grabe un formulario de contraseña)
- [ ] Que se vea un segundo que **todos los datos son ficticios**
- [ ] No mencionar su adscripción ni ningún expediente real
- [ ] Silenciar notificaciones del sistema

## Para cambiar algo

Edite el texto en `public/narracion/guion.json`, regenere esa pista suelta y
vuelva a correr el generador de este guion. La presentación mide de nuevo la
duración y reajusta sola todos los tiempos.
