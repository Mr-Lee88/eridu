/**
 * Sello de ERIDU, dibujado en SVG.
 *
 * Provisional: reproduce el sello real —anillo con greca, balanza y el nombre—
 * para que el membrete no dependa de un archivo que todavía no está en el
 * proyecto. En cuanto exista `public/eridu-sello.png`, se cambia por la imagen.
 */
export function SelloEridu({ tam = 64 }: { tam?: number }) {
  return (
    <svg
      width={tam}
      height={tam}
      viewBox="0 0 120 120"
      role="img"
      aria-label="Sello de ERIDU Consultores Jurídicos"
    >
      {/* Anillos */}
      <circle cx="60" cy="60" r="56" fill="none" stroke="currentColor" strokeWidth="1.6" />
      <circle cx="60" cy="60" r="50" fill="none" stroke="currentColor" strokeWidth="0.9" />
      <circle cx="60" cy="60" r="41" fill="none" stroke="currentColor" strokeWidth="0.9" />

      {/* Greca entre los anillos */}
      <g stroke="currentColor" strokeWidth="1.5" fill="none" opacity="0.85">
        {Array.from({ length: 36 }).map((_, i) => {
          const a = (i * Math.PI * 2) / 36;
          const r1 = 44.5;
          const r2 = 47.5;
          return (
            <line
              key={i}
              x1={60 + r1 * Math.cos(a)}
              y1={60 + r1 * Math.sin(a)}
              x2={60 + r2 * Math.cos(a)}
              y2={60 + r2 * Math.sin(a)}
            />
          );
        })}
      </g>

      {/* Balanza */}
      <g stroke="currentColor" strokeWidth="2" fill="none" strokeLinecap="round">
        <line x1="60" y1="40" x2="60" y2="82" />
        <line x1="36" y1="48" x2="84" y2="48" />
        <circle cx="36" cy="48" r="2.4" fill="currentColor" stroke="none" />
        <circle cx="84" cy="48" r="2.4" fill="currentColor" stroke="none" />
        <path d="M27 58 L36 48 L45 58 Z" fill="currentColor" stroke="none" opacity="0.9" />
        <path d="M75 58 L84 48 L93 58 Z" fill="currentColor" stroke="none" opacity="0.9" />
        <line x1="48" y1="82" x2="72" y2="82" />
      </g>

      {/* Cuña cuneiforme, el signo de Eridu */}
      <g fill="currentColor" opacity="0.9">
        <path d="M56 30 L60 24 L64 30 L60 34 Z" />
        <path d="M53 62 L58 58 L58 72 L53 68 Z" />
        <path d="M62 62 L67 58 L67 72 L62 68 Z" />
      </g>
    </svg>
  );
}
