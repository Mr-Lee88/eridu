import { requerirSesion } from "@/lib/sesion";
import { Navegacion } from "@/components/app/navegacion";

export default async function LayoutApp({ children }: { children: React.ReactNode }) {
  const perfil = await requerirSesion();

  return (
    <div className="lg:flex lg:min-h-screen">
      <Navegacion perfil={perfil} />
      <main className="flex-1 min-w-0 overflow-x-hidden">{children}</main>
    </div>
  );
}
