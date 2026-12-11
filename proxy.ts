import { NextResponse, type NextRequest } from "next/server";
import { haySesionUtil } from "@/lib/token-sesion";

/**
 * El guardia de la puerta.
 *
 * No habla con Supabase. Solo mira la cookie, con la MISMA definición de sesión
 * que usan las páginas (`haySesionUtil`). Que las dos capas compartan criterio
 * es lo que evita el rebote infinito entre el formulario y el panel.
 *
 * Tampoco borra la cookie muerta: borrarla desde el servidor fue lo que mataba
 * sesiones buenas. Una cookie inservible cuenta como no tener cookie, y se
 * sobrescribe sola al volver a entrar.
 */

// `/video` y `/presentacion.html` son el material de la demostración: tienen
// que abrirse con un enlace, sin pedir sesión a quien lo reciba.
const PUBLICAS = ["/ingresar", "/jurado", "/video", "/presentacion.html"];

export function proxy(request: NextRequest) {
  const ruta = request.nextUrl.pathname;
  const esPublica = PUBLICAS.some((p) => ruta.startsWith(p));
  const conSesion = haySesionUtil(request.cookies.getAll());

  if (!conSesion && !esPublica) {
    const destino = request.nextUrl.clone();
    destino.pathname = "/ingresar";
    destino.search = "";
    return NextResponse.redirect(destino);
  }

  // Quien ya entró no tiene nada que hacer en el formulario... salvo cuando
  // llega con un aviso. `requerirSesion()` manda a `/ingresar?error=inactivo`
  // cuando el token es válido pero el perfil está desactivado; sin esta
  // excepción sería el mismo rebote con otro disfraz.
  if (conSesion && ruta.startsWith("/ingresar") && !request.nextUrl.searchParams.has("error")) {
    const destino = request.nextUrl.clone();
    destino.pathname = "/";
    destino.search = "";
    return NextResponse.redirect(destino);
  }

  return NextResponse.next({ request });
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)"],
};
