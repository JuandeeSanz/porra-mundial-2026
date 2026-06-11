"use client";

import { useMemo, useState } from "react";
import { RONDAS, POSICIONES_11, FASES } from "@/lib/scoring";

const fmtFecha = new Intl.DateTimeFormat("es-ES", {
  day: "numeric",
  month: "short",
  hour: "2-digit",
  minute: "2-digit",
  timeZone: "Europe/Madrid",
});

async function guardar(section, payload) {
  const res = await fetch("/api/porra", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ section, payload }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || "Error al guardar");
  return data;
}

/* ---------------- Pestaña: Partidos ---------------- */
function TabPartidos({ matches }) {
  const [valores, setValores] = useState(() => {
    const v = {};
    for (const m of matches) {
      v[m.id] = {
        h: m.pred ? String(m.pred.homeGoals) : "",
        a: m.pred ? String(m.pred.awayGoals) : "",
      };
    }
    return v;
  });
  const [msg, setMsg] = useState(null);
  const [guardando, setGuardando] = useState(false);

  const ahora = Date.now();
  const grupos = useMemo(() => {
    const g = new Map();
    for (const m of matches) {
      const clave = m.phase === "GRUPOS" ? `Grupo ${m.grp}` : FASES[m.phase];
      if (!g.has(clave)) g.set(clave, []);
      g.get(clave).push(m);
    }
    return [...g.entries()];
  }, [matches]);

  function setVal(id, lado, valor) {
    if (valor !== "" && !/^\d{1,2}$/.test(valor)) return;
    setValores((prev) => ({ ...prev, [id]: { ...prev[id], [lado]: valor } }));
  }

  async function enviar() {
    setGuardando(true);
    setMsg(null);
    const payload = [];
    for (const m of matches) {
      const v = valores[m.id];
      if (!v || v.h === "" || v.a === "") continue;
      if (new Date(m.date).getTime() <= ahora) continue;
      payload.push({ matchId: m.id, homeGoals: Number(v.h), awayGoals: Number(v.a) });
    }
    try {
      const r = await guardar("matches", payload);
      setMsg({ ok: true, texto: `Guardadas ${r.guardados} predicciones ✓` });
    } catch (e) {
      setMsg({ ok: false, texto: e.message });
    }
    setGuardando(false);
  }

  return (
    <>
      <p className="muted small">
        Pon el marcador que crees para cada partido. Cada predicción se cierra cuando
        empieza ese partido. Marcador exacto: 3 pts · resultado: 1 pt.
      </p>
      {grupos.map(([titulo, lista]) => (
        <section className="card" key={titulo}>
          <h3>{titulo}</h3>
          {lista.map((m) => {
            const bloqueado = new Date(m.date).getTime() <= ahora;
            const v = valores[m.id] || { h: "", a: "" };
            return (
              <div className="matchrow" key={m.id}>
                <span className="team">
                  <span className="flag">{m.home.flag}</span>
                  <span className="name">{m.home.name}</span>
                </span>
                <span className="scorebox">
                  <input
                    className="input goal"
                    inputMode="numeric"
                    value={v.h}
                    disabled={bloqueado}
                    onChange={(e) => setVal(m.id, "h", e.target.value)}
                    aria-label={`Goles de ${m.home.name}`}
                  />
                  <span className="muted">-</span>
                  <input
                    className="input goal"
                    inputMode="numeric"
                    value={v.a}
                    disabled={bloqueado}
                    onChange={(e) => setVal(m.id, "a", e.target.value)}
                    aria-label={`Goles de ${m.away.name}`}
                  />
                </span>
                <span className="team right">
                  <span className="name">{m.away.name}</span>
                  <span className="flag">{m.away.flag}</span>
                </span>
                <span className="match-meta">
                  <span>
                    P{m.number} · {fmtFecha.format(new Date(m.date))}
                  </span>
                  {bloqueado && <span>🔒 cerrado</span>}
                  {m.status === "FINALIZADO" && (
                    <span>
                      Resultado: {m.homeGoals}-{m.awayGoals}
                    </span>
                  )}
                </span>
              </div>
            );
          })}
        </section>
      ))}
      <div className="card" style={{ position: "sticky", bottom: "0.6rem" }}>
        <button className="btn" onClick={enviar} disabled={guardando}>
          {guardando ? "Guardando…" : "Guardar predicciones"}
        </button>
        {msg && <span className={`form-msg ${msg.ok ? "ok" : "error"}`}> {msg.texto}</span>}
      </div>
    </>
  );
}

/* ---------------- Pestaña: Cuadro ---------------- */
function TabCuadro({ teams, bracket, cerrado }) {
  const [picks, setPicks] = useState(() => {
    const p = {};
    for (const r of RONDAS) p[r.key] = new Set();
    for (const b of bracket) p[b.round]?.add(b.teamId);
    return p;
  });
  const [msgs, setMsgs] = useState({});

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
      await guardar("bracket", { round, teamIds: [...picks[round]] });
      setMsgs((m) => ({ ...m, [round]: { ok: true, texto: "Guardado ✓" } }));
    } catch (e) {
      setMsgs((m) => ({ ...m, [round]: { ok: false, texto: e.message } }));
    }
  }

  const grupos = "ABCDEFGHIJKL".split("");

  return (
    <>
      <p className="muted small">
        Marca qué equipos crees que llegarán a cada ronda, quién será campeón y quién
        quedará tercero. Se cierra en la fecha límite global.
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
                <button
                  className="btn sm"
                  onClick={() => enviarRonda(r.key)}
                  disabled={cerrado}
                >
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
                      <label
                        className={`chip pick${checked ? " checked" : ""}`}
                        key={t.id}
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          disabled={cerrado || (!checked && set.size >= r.max)}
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

/* ---------------- Pestaña: Premios ---------------- */
function TabPremios({ categorias, premios, cerrado }) {
  const [valores, setValores] = useState(() => {
    const v = {};
    for (const p of premios) v[p.categoryId] = p.answer;
    return v;
  });
  const [msg, setMsg] = useState(null);
  const [guardando, setGuardando] = useState(false);

  async function enviar() {
    setGuardando(true);
    setMsg(null);
    try {
      const payload = categorias.map((c) => ({
        categoryId: c.id,
        answer: valores[c.id] || "",
      }));
      await guardar("awards", payload);
      setMsg({ ok: true, texto: "Premios guardados ✓" });
    } catch (e) {
      setMsg({ ok: false, texto: e.message });
    }
    setGuardando(false);
  }

  return (
    <section className="card">
      <p className="muted small">
        Escribe el nombre del jugador o selección que crees que ganará cada premio. Las
        tildes y mayúsculas dan igual.
      </p>
      {categorias.map((c) => (
        <label className="field" key={c.id}>
          <span>
            {c.name}
            {c.description ? ` — ${c.description}` : ""}
          </span>
          <input
            className="input"
            value={valores[c.id] || ""}
            disabled={cerrado}
            maxLength={120}
            onChange={(e) =>
              setValores((prev) => ({ ...prev, [c.id]: e.target.value }))
            }
          />
        </label>
      ))}
      <button className="btn" onClick={enviar} disabled={cerrado || guardando}>
        {guardando ? "Guardando…" : "Guardar premios"}
      </button>
      {msg && <span className={`form-msg ${msg.ok ? "ok" : "error"}`}> {msg.texto}</span>}
    </section>
  );
}

/* ---------------- Pestaña: Mejor 11 ---------------- */
function TabMejor11({ best11, cerrado }) {
  const [valores, setValores] = useState(() => {
    const v = {};
    for (const p of best11) v[p.slot] = p.playerName;
    return v;
  });
  const [msg, setMsg] = useState(null);
  const [guardando, setGuardando] = useState(false);

  async function enviar() {
    setGuardando(true);
    setMsg(null);
    try {
      const payload = POSICIONES_11.map((pos, i) => ({
        slot: i + 1,
        position: pos,
        playerName: valores[i + 1] || "",
      }));
      await guardar("best11", payload);
      setMsg({ ok: true, texto: "Mejor 11 guardado ✓" });
    } catch (e) {
      setMsg({ ok: false, texto: e.message });
    }
    setGuardando(false);
  }

  return (
    <section className="card">
      <p className="muted small">
        Tu once ideal del torneo (1-4-3-3). Cada jugador que coincida con el Mejor 11
        oficial suma puntos, esté en la posición que esté.
      </p>
      {POSICIONES_11.map((pos, i) => (
        <label className="field" key={i}>
          <span>
            {i + 1}. {pos === "POR" ? "Portero" : pos === "DEF" ? "Defensa" : pos === "MED" ? "Centrocampista" : "Delantero"}
          </span>
          <input
            className="input"
            value={valores[i + 1] || ""}
            disabled={cerrado}
            maxLength={80}
            onChange={(e) =>
              setValores((prev) => ({ ...prev, [i + 1]: e.target.value }))
            }
          />
        </label>
      ))}
      <button className="btn" onClick={enviar} disabled={cerrado || guardando}>
        {guardando ? "Guardando…" : "Guardar Mejor 11"}
      </button>
      {msg && <span className={`form-msg ${msg.ok ? "ok" : "error"}`}> {msg.texto}</span>}
    </section>
  );
}

/* ---------------- Componente principal ---------------- */
export default function MiPorra({ data }) {
  const [tab, setTab] = useState("partidos");
  const cerrado = data.lockDate ? Date.now() >= new Date(data.lockDate).getTime() : false;

  const predPorPartido = useMemo(
    () => new Map(data.predicciones.map((p) => [p.matchId, p])),
    [data.predicciones]
  );
  const matches = useMemo(
    () => data.matches.map((m) => ({ ...m, pred: predPorPartido.get(m.id) || null })),
    [data.matches, predPorPartido]
  );

  const TABS = [
    ["partidos", "Partidos"],
    ["cuadro", "Cuadro"],
    ["premios", "Premios"],
    ["mejor11", "Mejor 11"],
  ];

  return (
    <>
      <h1>Mi porra</h1>
      {cerrado && (
        <div className="banner">
          La fecha límite ya pasó: el cuadro, los premios y el Mejor 11 están cerrados.
          Las predicciones de partidos siguen abiertas hasta el inicio de cada partido.
        </div>
      )}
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
      {tab === "partidos" && <TabPartidos matches={matches} />}
      {tab === "cuadro" && (
        <TabCuadro teams={data.teams} bracket={data.bracket} cerrado={cerrado} />
      )}
      {tab === "premios" && (
        <TabPremios categorias={data.categorias} premios={data.premios} cerrado={cerrado} />
      )}
      {tab === "mejor11" && <TabMejor11 best11={data.best11} cerrado={cerrado} />}
    </>
  );
}
