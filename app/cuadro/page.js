import { prisma } from "@/lib/db";
import { RONDAS, FASES } from "@/lib/scoring";

export const dynamic = "force-dynamic";

const fmtFecha = new Intl.DateTimeFormat("es-ES", {
  day: "numeric",
  month: "short",
  hour: "2-digit",
  minute: "2-digit",
  timeZone: "Europe/Madrid",
});

export default async function Cuadro() {
  const [teams, rounds, koMatches] = await Promise.all([
    prisma.team.findMany(),
    prisma.officialRound.findMany(),
    prisma.match.findMany({
      where: { phase: { not: "GRUPOS" } },
      orderBy: { number: "asc" },
      include: { homeTeam: true, awayTeam: true, venue: true },
    }),
  ]);
  const teamsById = new Map(teams.map((t) => [t.id, t]));
  const porRonda = new Map();
  for (const r of rounds) {
    if (!porRonda.has(r.round)) porRonda.set(r.round, []);
    const t = teamsById.get(r.teamId);
    if (t) porRonda.get(r.round).push(t);
  }

  return (
    <>
      <h1>Cuadro del torneo</h1>
      <p className="muted small">
        Equipos clasificados oficialmente en cada ronda. El administrador los va
        marcando según avanza el Mundial; con ellos se puntúan los cuadros de cada porra.
      </p>

      <div className="card">
        <div className="bracket">
          {RONDAS.map((r) => {
            const lista = (porRonda.get(r.key) || []).sort((a, b) =>
              a.name.localeCompare(b.name)
            );
            return (
              <div className="col" key={r.key}>
                <h3>
                  {r.nombre} <span className="muted small">({lista.length}/{r.max})</span>
                </h3>
                {lista.length === 0 ? (
                  <p className="muted small">Por definir</p>
                ) : (
                  lista.map((t) => (
                    <div className="chip" key={t.id}>
                      {t.flag} {t.name}
                    </div>
                  ))
                )}
              </div>
            );
          })}
        </div>
      </div>

      <div className="section-head">
        <h2>Partidos de eliminatorias</h2>
      </div>
      <div className="card">
        {koMatches.map((m) => (
          <div className="matchrow" key={m.id}>
            <span className="team">
              <span className="flag">{m.homeTeam ? m.homeTeam.flag : "·"}</span>
              <span className="name">{m.homeTeam ? m.homeTeam.name : m.homeLabel || "Por definir"}</span>
            </span>
            {m.status === "FINALIZADO" ? (
              <span className="score">
                {m.homeGoals} - {m.awayGoals}
              </span>
            ) : (
              <span className="score pending">{fmtFecha.format(m.date)}</span>
            )}
            <span className="team right">
              <span className="name">{m.awayTeam ? m.awayTeam.name : m.awayLabel || "Por definir"}</span>
              <span className="flag">{m.awayTeam ? m.awayTeam.flag : "·"}</span>
            </span>
            <span className="match-meta">
              <span>
                P{m.number} · {FASES[m.phase]}
              </span>
              {m.venue && <span>📍 {m.venue.city}</span>}
              {m.note && <span className="gold">{m.note}</span>}
            </span>
          </div>
        ))}
      </div>
    </>
  );
}
