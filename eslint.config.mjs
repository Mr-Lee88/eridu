import next from "eslint-config-next";

/**
 * Configuración plana. `eslint-config-next` ya exporta un arreglo de configs,
 * así que se extiende directo.
 *
 * Antes usaba `FlatCompat`, que exige `@eslint/eslintrc` —una dependencia que
 * no estaba instalada—, y el linter llevaba todo el proyecto reventando sin
 * que nadie lo notara. Un linter roto es peor que no tenerlo: da la falsa
 * impresión de que algo revisa el código.
 */
const config = [
  ...next,
  { ignores: [".next/**", "node_modules/**", "supabase/*.json"] },
];

export default config;
