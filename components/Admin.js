"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { RONDAS, POSICIONES_11, FASES } from "@/lib/scoring";

async function accion(action, payload) {
  const res = await fetch("/api/admin", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ action, payload }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || "Error al guardar");
  return data;
}

function aLocalInput(iso) {
  // ISO UTC -> valor para <input type="datetime-local"> en hora local del navegador
  if (!iso) return "";
  const d = new Date(iso);
  const pad = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(
    d.getHours()
  )}:${pad(d.getMinutes())}`;
}

/* ---------------- Resultados ---------------- */
function TabResultados({ matches }) {
  const router = useRouter();
  const [valores, setValores] = useState(() => {
    const v = {};
    for (const m of matches) {
      v[m.id] = {
        h: m.homeGoals == null ? "" : String(m.homeGoals),
        a: m.awayGoals == null ? "" : String(m.awayGoals),
        fin: m.status === "FINALIZADO",
        note: m.note || "",
      };
    }
    return v;
  });
  const [msgs, setMsgs] = useState({});

  const grupos = useMemo(() => {
    const g = new Map();
    for (const m of matches) {
      const clave = m.phase === "GRUPOS" ? `Grupo ${m.grp}` : FASES[m.phase];
      if (!g.has(clave)) g.set(clave, []);
      g.get(clave).push(m);
    }
    return [...g.entries()];
  }, [matches]);

  function setVal(id, campo, valor) {
    setValores((prev) => ({ ...prev, [id]: { ...prev[id], [campo]: valor } }));
  }

  async function guardarUno(m) {
    const v = valores[m.id];
    setMsgs((x) => ({ ...x, [m.id]: null }));
    try {
      await accion("resultado", {
        matchId: m.id,
        homeGoals: v.h,
        awayGoals: v.a,
        finalizado: v.fin,
        note: v.note,
      });
      setMsgs((x) => ({ ...x, [m.id]: { ok: true, texto: "✓" } }));
      router.refresh();
    } catch (e) {
      setMsgs((x) => ({ ...x, [m.id]: { ok: false, texto: e.message } }));
    }
  }

  return (
    <>
      <p className="muted small">
        Introduce el marcador final (con prórroga si la hubo), marca «Fin» y guarda. La
        nota es opcional (ej. «4-2 en penaltis»).
      </p>
      {grupos.map(([titulo, lista]) => (
        <section className="card" key={titulo}>
          <h3>{titulo}</h3>
          {lista.map((m) => {
            const v = valores[m.id];
            const msg = msgs[m.id];
            return (
              <div className="matchrow" key={m.id}>
                <span className="team">
                  <span className="flag">{m.homeFlag}</span>
                  <span className="name">{m.homeName}</span>
                </span>
                <span className="scorebox">
                  <input
                    className="input goal"
                    inputMode="numeric"
                    value={v.h}
                    onChange={(e) => setVal(m.id, "h", e.target.value.replace(/\D/g, "").slice(0, 2))}
                    aria-label="Goles local"
                  />
                  <span className="muted">-</span>
                  <input
                    className="input goal"
                    inputMode="numeric"
                    value={v.a}
                    onChange={(e) => setVal(m.id, "a", e.target.value.replace(/\D/g, "").slice(0, 2))}
                    aria-label="Goles visitante"
                  />
                </span>
                <span className="team right">
                  <span className="name">{m.awayName}</span>
                  <span className="flag">{m.awayFlag}</span>
                </span>
                <span className="match-meta" style={{ alignItems: "center" }}>
                  <span>P{m.number}</span>
                  <label style={{ display: "inline-flex", gap: "0.25rem", alignItems: "center" }}>
                    <input
                      type="checkbox"
                      checked={v.fin}
                      onChange={(e) => setVal(m.id, "fin", e.target.checked)}
                    />
                    Fin
                  </label>
                  <input
                    className="input"
                    style={{ maxWidth: "14rem", padding: "0.2rem 0.45rem" }}
                    placeholder="Nota (opcional)"
                    value={v.note}
                    onChange={(e) => setVal(m.id, "note", e.target.value)}
                  />
                  <button className="btn sm" onClick={() => guardarUno(m)}>
                    Guardar
                  </button>
                  {msg && (
                    <span className={`form-msg ${msg.ok ? "ok" : "error"}`}>{msg.texto}</span>
                  )}
                </span>
              </div>
            );
          })}
        </section>
      ))}
    </>
  );
}

/* ---------------- Partidos (fecha, sede, equipos) ---------------- */
function TabPartidos({ matches, venues, teams }) {
  const router = useRouter();
  const [valores, setValores] = useState(() => {
    const v = {};
    for (const m of matches) {
      v[m.id] = {
        date: aLocalInput(m.date),
        venueId: m.venueId || "",
        homeTeamId: m.homeTeamId || "",
        awayTeamId: m.awayTeamId || "",
      };
    }
    return v;
  });
  const [msgs, setMsgs] = useState({});

  function setVal(id, campo, valor) {
    setValores((prev) => ({ ...prev, [id]: { ...prev[id], [campo]: valor } }));
  }

  async function guardarUno(m) {
    const v = valores[m.id];
    setMsgs((x) => ({ ...x, [m.id]: null }));
    try {
      await accion("partido", {
        matchId: m.id,
        date: v.date ? new Date(v.date).toISOString() : null,
        venueId: v.venueId || null,
        homeTeamId: v.homeTeamId || null,
        awayTeamId: v.awayTeamId || null,
      });
      setMsgs((x) => ({ ...x, [m.id]: { ok: true, texto: "✓" } }));
      router.refresh();
    } catch (e) {
      setMsgs((x) => ({ ...x, [m.id]: { ok: false, texto: e.message } }));
    }
  }

  return (
    <>
      <p className="muted small">
        Ajusta fecha y sede de cualquier partido (la hora se introduce en tu hora local) y
        asigna los equipos de las eliminatorias cuando se conozcan los cruces.
      </p>
      <section className="card">
        {matches.map((m) => {
          const v = valores[m.id];
          const msg = msgs[m.id];
          const esKO = m.phase !== "GRUPOS";
          return (
            <div key={m.id} style={{ borderBottom: "1px dashed var(--line-soft)", padding: "0.55rem 0" }}>
              <strong>
                P{m.number} · {m.phase === "GRUPOS" ? `Grupo ${m.grp}` : FASES[m.phase]} ·{" "}
                {m.homeName} vs {m.awayName}
              </strong>
              <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap", marginTop: "0.4rem", alignItems: "center" }}>
                <input
                  className="input"
                  style={{ maxWidth: "14rem" }}
                  type="datetime-local"
                  value={v.date}
                  onChange={(e) => setVal(m.id, "date", e.target.value)}
                />
                <select
                  className="input"
                  style={{ maxWidth: "16rem" }}
                  value={v.venueId}
                  onChange={(e) => setVal(m.id, "venueId", e.target.value)}
                >
                  <option value="">— Sede —</option>
                  {venues.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name} ({s.city})
                    </option>
                  ))}
                </select>
                {esKO && (
                  <>
                    <select
                      className="input"
                      style={{ maxWidth: "13rem" }}
                      value={v.homeTeamId}
                      onChange={(e) => setVal(m.id, "homeTeamId", e.target.value)}
                    >
                      <option value="">— Local —</option>
                      {teams.map((t) => (
                        <option key={t.id} value={t.id}>
                          {t.name}
                        </option>
                      ))}
                    </select>
                    <select
                      className="input"
                      style={{ maxWidth: "13rem" }}
                      value={v.awayTeamId}
                      onChange={(e) => setVal(m.id, "awayTeamId", e.target.value)}
                    >
                      <option value="">— Visitante —</option>
                      {teams.map((t) => (
                        <option key={t.id} value={t.id}>
                          {t.name}
                        </option>
                      ))}
                    </select>
                  </>
                )}
                <button className="btn sm" onClick={() => guardarUno(m)}>
                  Guardar
                </button>
                {msg && (
                  <span className={`form-msg ${msg.ok ? "ok" : "error"}`}>{msg.texto}</span>
                )}
              </div>
            </div>
          );
        })}
      </section>
    </>
  );
}

/* ---------------- Rondas oficiales ---------------- */
function TabRondas({ teams, rounds }) {
  const router = useRouter();
  const [picks, setPicks] = useState(() => {
    const p = {};
    for (const r of RONDAS) p[r.key] = new Set();
    for (const r of rounds) p[r.round]?.add(r.teamId);
    return p;
  });
  const [msgs, setMsgs] = useState({});
  const grupos = "ABCDEFGHIJKL".split("");

  function toggle(round, max, teamId) {
    setPicks((prev) => {
      const set = new Set(prev[round]);
      if (set.has(teamId)) set.delete(teamId);
      else if (set.size < max) set.add(teamId);
      return { ...prev, [round]: set };
    });
  }

  async function enviarRonda(round) {
    setMsgs((m) => ({ ...m, [round]: null }));
    try {
      await accion("ronda", { round, teamIds: [...picks[round]] });
      setMsgs((m) => ({ ...m, [round]: { ok: true, texto: "Guardado ✓" } }));
      router.refresh();
    } catch (e) {
      setMsgs((m) => ({ ...m, [round]: { ok: false, texto: e.message } }));
    }
  }

  return (
    <>
      <p className="muted small">
        Marca los equipos que se clasifican oficialmente para cada ronda según avanza el
        torneo. Con esto se puntúan los cuadros de los participantes.
      </p>
      {RONDAS.map((r) => {
        const set = picks[r.key];
        const msg = msgs[r.key];
        return (
          <section className="card" key={r.key}>
            <div className="section-head" style={{ margin: 0 }}>
              <h3>
                {r.nombre}{" "}
                <span className="muted small">
                  ({set.size}/{r.max})
                </span>
              </h3>
              <span>
                <button className="btn sm" onClick={() => enviarRonda(r.key)}>
                  Guardar
                </button>
                {msg && (
                  <span className={`form-msg ${msg.ok ? "ok" : "error"}`}> {msg.texto}</span>
                )}
              </span>
            </div>
            {grupos.map((g) => (
              <p key={g} style={{ margin: "0.35rem 0" }}>
                <span className="muted small" style={{ marginRight: "0.3rem" }}>
                  {g}:
                </span>
                {teams
                  .filter((t) => t.grp === g)
                  .map((t) => {
                    const checked = set.has(t.id);
                    return (
                      <label className={`chip pick${checked ? " checked" : ""}`} key={t.id}>
                        <input
                          type="checkbox"
                          checked={checked}
                          disabled={!checked && set.size >= r.max}
                          onChange={() => toggle(r.key, r.max, t.id)}
                        />
                        {t.flag} {t.name}
                      </label>
                    );
                  })}
              </p>
            ))}
          </section>
        );
      })}
    </>
  );
}

/* ---------------- Premios oficiales ---------------- */
function TabPremios({ categorias }) {
  const router = useRouter();
  const [valores, setValores] = useState(() => {
    const v = {};
    for (const c of categorias) v[c.id] = c.officialAnswer || "";
    return v;
  });
  const [nuevo, setNuevo] = useState({ name: "", description: "" });
  const [msgs, setMsgs] = useState({});

  async function guardarUno(id) {
    setMsgs((m) => ({ ...m, [id]: null }));
    try {
      await accion("premioOficial", { categoryId: id, officialAnswer: valores[id] });
      setMsgs((m) => ({ ...m, [id]: { ok: true, texto: "✓" } }));
      router.refresh();
    } catch (e) {
      setMsgs((m) => ({ ...m, [id]: { ok: false, texto: e.message } }));
    }
  }

  async function borrar(id) {
    if (!window.confirm("¿Borrar este premio? Se borran también las respuestas de los participantes.")) return;
    try {
      await accion("premioBorrar", { categoryId: id });
      router.refresh();
    } catch (e) {
      setMsgs((m) => ({ ...m, [id]: { ok: false, texto: e.message } }));
    }
  }

  async function crear() {
    setMsgs((m) => ({ ...m, nuevo: null }));
    try {
      await accion("premioNuevo", nuevo);
      setNuevo({ name: "", description: "" });
      setMsgs((m) => ({ ...m, nuevo: { ok: true, texto: "Premio creado ✓" } }));
      router.refresh();
    } catch (e) {
      setMsgs((m) => ({ ...m, nuevo: { ok: false, texto: e.message } }));
    }
  }

  return (
    <>
      <p className="muted small">
        Cuando se conozca el ganador oficial de un premio, escríbelo y guarda. Puedes
        admitir varias respuestas válidas separándolas con «|» (ej. «Mbappé|Kylian Mbappé»).
      </p>
      <section className="card">
        {categorias.map((c) => {
          const msg = msgs[c.id];
          return (
            <div className="field" key={c.id} style={{ marginBottom: "0.9rem" }}>
              <span className="muted small">
                {c.name}
                {c.description ? ` — ${c.description}` : ""}
              </span>
              <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap", alignItems: "center" }}>
                <input
                  className="input"
                  style={{ maxWidth: "22rem" }}
                  placeholder="Ganador oficial"
                  value={valores[c.id]}
                  onChange={(e) =>
                    setValores((prev) => ({ ...prev, [c.id]: e.target.value }))
                  }
                />
                <button className="btn sm" onClick={() => guardarUno(c.id)}>
                  Guardar
                </button>
                <button className="btn sm danger" onClick={() => borrar(c.id)}>
                  Borrar
                </button>
                {msg && (
                  <span className={`form-msg ${msg.ok ? "ok" : "error"}`}>{msg.texto}</span>
                )}
              </div>
            </div>
          );
        })}
      </section>
      <section className="card">
        <h3>Añadir premio</h3>
        <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap", alignItems: "center" }}>
          <input
            className="input"
            style={{ maxWidth: "16rem" }}
            placeholder="Nombre"
            value={nuevo.name}
            onChange={(e) => setNuevo((p) => ({ ...p, name: e.target.value }))}
          />
          <input
            className="input"
            style={{ maxWidth: "22rem" }}
            placeholder="Descripción (opcional)"
            value={nuevo.description}
            onChange={(e) => setNuevo((p) => ({ ...p, description: e.target.value }))}
          />
          <button className="btn sm" onClick={crear}>
            Crear
          </button>
          {msgs.nuevo && (
            <span className={`form-msg ${msgs.nuevo.ok ? "ok" : "error"}`}>
              {msgs.nuevo.texto}
            </span>
          )}
        </div>
      </section>
    </>
  );
}

/* ---------------- Mejor 11 oficial ---------------- */
function TabMejor11({ best11 }) {
  const router = useRouter();
  const [valores, setValores] = useState(() => {
    const v = {};
    for (const p of best11) v[p.slot] = p.playerName;
    return v;
  });
  const [msg, setMsg] = useState(null);

  async function enviar() {
    setMsg(null);
    try {
      const payload = POSICIONES_11.map((pos, i) => ({
        slot: i + 1,
        position: pos,
        playerName: valores[i + 1] || "",
      }));
      await accion("mejor11", payload);
      setMsg({ ok: true, texto: "Mejor 11 oficial guardado ✓" });
      router.refresh();
    } catch (e) {
      setMsg({ ok: false, texto: e.message });
    }
  }

  return (
    <section className="card">
      <p className="muted small">
        El once ideal oficial del torneo (se compara con el de cada participante por
        nombre, sin tener en cuenta tildes ni mayúsculas).
      </p>
      {POSICIONES_11.map((pos, i) => (
        <label className="field" key={i}>
          <span>
            {i + 1}. {pos}
          </span>
          <input
            className="input"
            style={{ maxWidth: "22rem" }}
            value={valores[i + 1] || ""}
            onChange={(e) =>
              setValores((prev) => ({ ...prev, [i + 1]: e.target.value }))
            }
          />
        </label>
      ))}
      <button className="btn" onClick={enviar}>
        Guardar Mejor 11 oficial
      </button>
      {msg && <span className={`form-msg ${msg.ok ? "ok" : "error"}`}> {msg.texto}</span>}
    </section>
  );
}

/* ---------------- Ajustes y usuarios ---------------- */
function TabAjustes({ config, users, miId }) {
  const router = useRouter();
  const [title, setTitle] = useState(config.title);
  const [lockDate, setLockDate] = useState(aLocalInput(config.lockDate));
  const [msg, setMsg] = useState(null);
  const [msgU, setMsgU] = useState(null);

  async function guardarConfig() {
    setMsg(null);
    try {
      await accion("config", {
        title,
        lockDate: lockDate ? new Date(lockDate).toISOString() : null,
      });
      setMsg({ ok: true, texto: "Ajustes guardados ✓" });
      router.refresh();
    } catch (e) {
      setMsg({ ok: false, texto: e.message });
    }
  }

  async function toggleAdmin(u) {
    setMsgU(null);
    try {
      await accion("usuarioAdmin", { userId: u.id, isAdmin: !u.isAdmin });
      router.refresh();
    } catch (e) {
      setMsgU({ ok: false, texto: e.message });
    }
  }

  async function borrarUsuario(u) {
    if (!window.confirm(`¿Borrar a ${u.name} y toda su porra? No se puede deshacer.`)) return;
    setMsgU(null);
    try {
      await accion("usuarioBorrar", { userId: u.id });
      router.refresh();
    } catch (e) {
      setMsgU({ ok: false, texto: e.message });
    }
  }

  return (
    <>
      <section className="card">
        <h3>Ajustes generales</h3>
        <label className="field">
          <span>Título de la porra</span>
          <input
            className="input"
            style={{ maxWidth: "22rem" }}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
          />
        </label>
        <label className="field">
          <span>
            Fecha límite para cuadro, premios y Mejor 11 (en tu hora local)
          </span>
          <input
            className="input"
            style={{ maxWidth: "16rem" }}
            type="datetime-local"
            value={lockDate}
            onChange={(e) => setLockDate(e.target.value)}
          />
        </label>
        <button className="btn" onClick={guardarConfig}>
          Guardar ajustes
        </button>
        {msg && <span className={`form-msg ${msg.ok ? "ok" : "error"}`}> {msg.texto}</span>}
        <p className="muted small" style={{ marginTop: "0.8rem" }}>
          El código de invitación y los emails admin se cambian en las variables de
          entorno de Vercel (INVITE_CODE, ADMIN_EMAILS).
        </p>
      </section>

      <section className="card">
        <h3>Participantes ({users.length})</h3>
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>Nombre</th>
                <th>Email</th>
                <th>Admin</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {users.map((u) => (
                <tr key={u.id}>
                  <td>
                    {u.name}
                    {u.id === miId ? " (tú)" : ""}
                  </td>
                  <td className="muted">{u.email}</td>
                  <td>{u.isAdmin ? "✓" : "—"}</td>
                  <td>
                    {u.id !== miId && (
                      <>
                        <button className="btn sm secondary" onClick={() => toggleAdmin(u)}>
                          {u.isAdmin ? "Quitar admin" : "Hacer admin"}
                        </button>{" "}
                        <button className="btn sm danger" onClick={() => borrarUsuario(u)}>
                          Borrar
                        </button>
                      </>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {msgU && <span className={`form-msg ${msgU.ok ? "ok" : "error"}`}>{msgU.texto}</span>}
      </section>
    </>
  );
}

/* ---------------- Componente principal ---------------- */
export default function Admin({ data }) {
  const [tab, setTab] = useState("resultados");

  const TABS = [
    ["resultados", "Resultados"],
    ["partidos", "Partidos"],
    ["rondas", "Rondas"],
    ["premios", "Premios"],
    ["mejor11", "Mejor 11"],
    ["ajustes", "Ajustes"],
  ];

  return (
    <>
      <h1>Panel de administración</h1>
      <div className="tabs" role="tablist">
        {TABS.map(([key, label]) => (
          <button
            key={key}
            className={`tab${tab === key ? " active" : ""}`}
            onClick={() => setTab(key)}
            role="tab"
            aria-selected={tab === key}
          >
            {label}
          </button>
        ))}
      </div>
      {tab === "resultados" && <TabResultados matches={data.matches} />}
      {tab === "partidos" && (
        <TabPartidos matches={data.matches} venues={data.venues} teams={data.teams} />
      )}
      {tab === "rondas" && <TabRondas teams={data.teams} rounds={data.rounds} />}
      {tab === "premios" && <TabPremios categorias={data.categorias} />}
      {tab === "mejor11" && <TabMejor11 best11={data.best11} />}
      {tab === "ajustes" && (
        <TabAjustes config={data.config} users={data.users} miId={data.miId} />
      )}
    </>
  );
}
