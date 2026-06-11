"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";

const LINKS = [
  ["/", "Inicio"],
  ["/calendario", "Calendario"],
  ["/grupos", "Grupos"],
  ["/cuadro", "Cuadro"],
  ["/mi-porra", "Mi porra"],
  ["/clasificacion", "Clasificación"],
  ["/porras", "Porras"],
  ["/equipos", "Equipos"],
  ["/sedes", "Sedes"],
  ["/info", "Info"],
];

export default function Navbar({ user }) {
  const pathname = usePathname();
  const router = useRouter();
  const [open, setOpen] = useState(false);

  async function salir() {
    await fetch("/api/auth/logout", { method: "POST" });
    setOpen(false);
    router.push("/");
    router.refresh();
  }

  return (
    <nav className="nav">
      <div className="nav-inner">
        <Link href="/" className="brand" onClick={() => setOpen(false)}>
          <span className="ball">⚽</span>La Porra <em>Mundial 2026</em>
        </Link>
        <button
          className="nav-toggle"
          aria-label="Abrir menú"
          aria-expanded={open}
          onClick={() => setOpen(!open)}
        >
          ☰
        </button>
        <div className={`nav-links${open ? " open" : ""}`}>
          {LINKS.map(([href, label]) => (
            <Link
              key={href}
              href={href}
              className={pathname === href ? "active" : ""}
              onClick={() => setOpen(false)}
            >
              {label}
            </Link>
          ))}
          {user?.admin && (
            <Link
              href="/admin"
              className={pathname === "/admin" ? "active" : ""}
              onClick={() => setOpen(false)}
            >
              Admin
            </Link>
          )}
          {user ? (
            <>
              <span className="muted small" style={{ padding: "0.35rem 0.4rem" }}>
                Hola, {user.name}
              </span>
              <a
                href="#"
                onClick={(e) => {
                  e.preventDefault();
                  salir();
                }}
              >
                Salir
              </a>
            </>
          ) : (
            <Link href="/login" className="cta" onClick={() => setOpen(false)}>
              Entrar
            </Link>
          )}
        </div>
      </div>
    </nav>
  );
}
