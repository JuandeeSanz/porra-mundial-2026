"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";

export default function RegistroPage() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [invite, setInvite] = useState("");
  const [msg, setMsg] = useState(null);
  const [cargando, setCargando] = useState(false);

  async function enviar(e) {
    e.preventDefault();
    setCargando(true);
    setMsg(null);
    const res = await fetch("/api/auth/register", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, email, password, invite }),
    });
    const data = await res.json().catch(() => ({}));
    setCargando(false);
    if (!res.ok) {
      setMsg(data.error || "No se pudo crear la cuenta");
      return;
    }
    router.push("/mi-porra");
    router.refresh();
  }

  return (
    <div style={{ maxWidth: 420, margin: "2rem auto" }}>
      <div className="card">
        <h1>Crear cuenta</h1>
        <p className="small muted">
          Necesitas el código de invitación que te haya pasado quien organiza la porra.
        </p>
        <form onSubmit={enviar}>
          <label className="field">
            <span>Tu nombre (se verá en la clasificación)</span>
            <input
              className="input"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
              minLength={2}
              maxLength={40}
            />
          </label>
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
            <span>Contraseña (mínimo 6 caracteres)</span>
            <input
              className="input"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              minLength={6}
              autoComplete="new-password"
            />
          </label>
          <label className="field">
            <span>Código de invitación</span>
            <input
              className="input"
              value={invite}
              onChange={(e) => setInvite(e.target.value)}
            />
          </label>
          <button className="btn" disabled={cargando}>
            {cargando ? "Creando…" : "Crear cuenta"}
          </button>
          {msg && <p className="form-msg error">{msg}</p>}
        </form>
        <hr className="cal" />
        <p className="small muted">
          ¿Ya tienes cuenta?{" "}
          <Link className="gold" href="/login">
            Entrar
          </Link>
        </p>
      </div>
    </div>
  );
}
