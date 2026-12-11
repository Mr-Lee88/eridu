# ERIDU

**La certeza del derecho, desde sus fundamentos.**

Plataforma de gestión jurídica e inteligencia artificial para despachos de amparo.
Construida para el **Legal AI Hackathon by Lawgic**, 11 de diciembre de 2026.

> La inteligencia artificial complementa el criterio del abogado. No lo sustituye.

## En línea

**https://eridu-hackaton88.vercel.app**

Para el jurado: **https://eridu-hackaton88.vercel.app/jurado** entra directo, sin
contraseña.

---

## Cuentas de demostración

Todos los datos son **ficticios**: ni las empresas, ni los municipios, ni las personas
existen. Las autoridades son del tipo que sí existe, porque de eso depende que la demanda
se vea real.

| Cuenta | Rol | Contraseña | Qué ve |
|---|---|---|---|
| `admin@eridu.mx` | socio | `EriduDemo2026` | Todo el despacho |
| `jurado@eridu.mx` | socio | `EriduDemo2026` | Todo el despacho |
| `cliente@eridu.mx` | cliente | `EriduDemo2026` | **Solo sus asuntos** |

Las dos últimas tienen **acceso de un clic** desde la pantalla de entrada, sin teclear
contraseña. Por debajo usan el mismo `signInWithPassword` y la misma sesión: no se salta
ningún control, solo se ahorra escribir.

### La demostración que vale la pena hacer

Entre como **jurado** y mire Expedientes: tres asuntos. Cierre sesión, entre como
**cliente** y mire la misma pantalla: **un asunto**. Es la misma página y la misma
consulta; lo que cambia es quién pregunta. No hay ningún `if` filtrando en la interfaz —
lo decide una política de la base de datos.

---

## Qué hace

**OCR · Lectura de documentos.** Transcribe el acto reclamado *tal cual*, sin corregir
erratas, y propone los campos para construir la demanda.

**La decisión que sostiene el módulo:** el modelo **nunca califica su propia confianza**.
Devuelve el valor y la **cita literal** de dónde lo sacó; la banda la asigna el código,
comprobando dos cosas que cualquiera puede auditar: que la cita exista de verdad en el
texto, y que el valor cumpla el patrón del foro.

| ¿La cita existe en el texto? | ¿El valor cumple el patrón? | Banda |
|---|---|---|
| Sí | Sí | **VERIFICADO** |
| Sí | No | **PROBABLE** |
| No | — | **POSIBLE** |

Una alucinación no puede disfrazarse de dato verificado, porque quien reparte las bandas
no es el modelo. Y nada entra al expediente sin que una persona lo apruebe.

**Knowledge · Biblioteca jurídica.** Criterios de la Suprema Corte, traídos del
Repositorio Institucional del Bicentenario. Búsqueda de texto completo que no exige
acentos: `suspension` encuentra «suspensión». Cada criterio conserva su **registro
digital** y su **certificado SHA-256**. Si no está, se dice que no está: no se reconstruye
un rubro ni se ofrece uno parecido.

**Amparo · Demanda.** Arma la demanda de amparo indirecto con los datos aprobados, en
**tamaño oficio** y con membrete. Lo que falta sale como `[POR CONFIRMAR]`. Los conceptos
de violación **no se generan**: argumentar es criterio profesional.

**Expedientes.** Asuntos, partes, línea de tiempo y documentos. Cada actuación marca si es
interna o visible para el cliente.

**Shield.** La autorización vive en la base de datos, no en la interfaz. Once tablas, todas
con RLS. La sesión se define en un solo lugar, el proxy no habla con Supabase, salir es un
POST y la cookie es `httpOnly`.

---

## Correr en local

Requiere **Node 22+**.

```bash
pnpm install
cp .env.example .env.local   # llenar las tres variables
pnpm dev
```

Variables en `.env.local`:

```
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=
OPENROUTER_API_KEY=
```

La llave de OpenRouter **nunca** lleva prefijo `NEXT_PUBLIC_`: esas variables viajan al
navegador, y publicarla es regalarla.

---

## Estado

Seis de doce módulos funcionando de punta a punta.

| Módulo | Estado |
|---|---|
| Shield · Knowledge · OCR · Intelligence · Portal | Completo |
| Amparo · Expedientes · Core · Docs | Parcial |
| Plazos · Suspensión | Solo esquema |
| Agenda | Sin empezar |

**Lo que falta y conviene saber:** no hay formularios de alta —los asuntos y clientes de
la demostración se sembraron por SQL—; la demanda se arma al vuelo y no se guarda; y las
tablas de plazos están creadas pero vacías.

**ERIDU Plazos no calculará plazos como motor.** Mostrará la regla y su fundamento, y
marcará el vencimiento como **referencia** hasta que un abogado lo confirme. Las fuentes
discrepan en cuatro supuestos de la Ley de Amparo, y una fecha equivocada en amparo no es
un error de software.

---

## Stack

Next.js 16 · React 19 · Supabase con RLS · OpenRouter · Tailwind v4 · Vercel.
Código y comentarios en español.
