import { requerirSesion } from "@/lib/sesion";
import { BarraLateral } from "@/components/app/barra-lateral";

export default async function LayoutApp({ children }: { children: React.ReactNode }) {
  const perfil = await requerirSesion();

  return (
    <div className="flex min-h-screen">
      <BarraLateral perfil={perfil} />
      <main className="flex-1 min-w-0 overflow-x-hidden">{children}</main>
    </div>
  );
}
