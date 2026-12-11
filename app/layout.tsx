import type { Metadata } from "next";
import { Toaster } from "sonner";
import "./globals.css";

export const metadata: Metadata = {
  title: "ERIDU — El conocimiento al servicio del derecho",
  description:
    "Plataforma de gestión jurídica e inteligencia artificial para despachos de amparo. " +
    "La IA complementa el criterio del abogado; no lo sustituye.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es">
      <body>
        {children}
        <Toaster position="top-right" richColors />
      </body>
    </html>
  );
}
