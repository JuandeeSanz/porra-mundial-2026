"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [msg, setMsg] = useState(null);
  const [cargando, setCargando] = useState(false);

  async function enviar(e) {
    e.preventDefault();
    setCargando(true);
    setMsg(null);
    const res = await fetch("/api/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password }),
    });
    const data = await res.json().catch(() => ({}));
    setCargando(false);
    if (!res.ok) {
      setMsg(data.error || "No se pudo iniciar sesión");
      return;
    }
    const params = new URLSearchParams(window.location.search);
    const next = params.get("next");
    router.push(next && next.startsWith("/") ? next : "/mi-porra");
    router.refresh();
  }

  return (
    <div style={{ maxWidth: 420, margin: "2rem auto" }}>
      <div className="card">
        <h1>Entrar</h1>
        <form onSubmit={enviar}>
          <label className="field">
            <span>Email</span>
            <input
              className="input"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              autoComplete="email"
            />
          </label>
          <label className="field">
            <span>Contraseña</span>
            <input
              className="input"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              autoComplete="current-password"
            />
          </label>
          <button className="btn" disabled={cargando}>
            {cargando ? "Entrando…" : "Entrar"}
          </button>
          {msg && <p className="form-msg error">{msg}</p>}
        </form>
        <hr className="cal" />
        <p className="small muted">
          ¿Aún no tienes cuenta?{" "}
          <Link className="gold" href="/registro">
            Regístrate con el código de invitación
          </Link>
        </p>
      </div>
    </div>
  );
}
