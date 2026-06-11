import "./globals.css";
import { Barlow_Condensed, Inter } from "next/font/google";
import Navbar from "@/components/Navbar";
import { getSession } from "@/lib/auth";

const display = Barlow_Condensed({
  subsets: ["latin"],
  weight: ["500", "600", "700"],
  variable: "--font-display",
});
const body = Inter({ subsets: ["latin"], variable: "--font-body" });

export const metadata = {
  title: "La Porra · Mundial 2026",
  description:
    "Porra del Mundial 2026 entre amigos: calendario, grupos, cuadro de eliminatorias, premios, Mejor 11 y ranking de aciertos.",
};

export const dynamic = "force-dynamic";

export default async function RootLayout({ children }) {
  const session = await getSession();
  const user = session ? { name: session.name, admin: Boolean(session.admin) } : null;

  return (
    <html lang="es" className={`${display.variable} ${body.variable}`}>
      <body>
        <Navbar user={user} />
        <main className="container">{children}</main>
        <footer className="footer">
          <p>
            Porra Mundial 2026 · 11 jun – 19 jul 2026 · 🇨🇦 🇲🇽 🇺🇸
          </p>
          <p className="muted">
            Los horarios y sedes son orientativos y se ajustan en el panel de administración.
          </p>
        </footer>
      </body>
    </html>
  );
}
