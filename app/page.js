import Link from "next/link";
import { prisma } from "@/lib/db";
import { getRanking } from "@/lib/ranking";
import { FASES } from "@/lib/scoring";

export const dynamic = "force-dynamic";

const fmtFecha = new Intl.DateTimeFormat("es-ES", {
  weekday: "short",
  day: "numeric",
  month: "short",
  hour: "2-digit",
  minute: "2-digit",
  timeZone: "Europe/Madrid",
});

function NombreEquipo({ team, label, right }) {
  return (
    <span className={`team${right ? " right" : ""}`}>
      {right ? (
        <>
          <span className="name">{team ? team.name : label || "Por definir"}</span>
          <span className="flag">{team ? team.flag : "·"}</span>
        </>
      ) : (
        <>
          <span className="flag">{team ? team.flag : "·"}</span>
          <span className="name">{team ? team.name : label || "Por definir"}</span>
        </>
      )}
    </span>
  );
}

export default async function Inicio() {
  const ahora = new Date();
  const [proximos, ranking, config] = await Promise.all([
    prisma.match.findMany({
      where: { date: { gte: ahora } },
      orderBy: { date: "asc" },
      take: 6,
      include: { homeTeam: true, awayTeam: true, venue: true },
    }),
    getRanking(),
    prisma.config.findUnique({ where: { id: 1 } }),
  ]);
  const top = ranking.slice(0, 5);

  return (
    <>
      <section className="hero">
        <h1>
          {config?.title || "Porra Mundial 2026"} <span className="gold">⚽🏆</span>
        </h1>
        <p className="hero-flags">🇨🇦 🇲🇽 🇺🇸</p>
        <p>
          La porra del Mundial entre amigos: pronostica los 104 partidos, monta tu
          cuadro de eliminatorias, elige campeón, premios y tu Mejor 11. Cada acierto
          suma puntos en la clasificación.
        </p>
        <p style={{ display: "flex", gap: "0.6rem", flexWrap: "wrap" }}>
          <Link className="btn" href="/mi-porra">
            Rellenar mi porra
          </Link>
          <Link className="btn secondary" href="/clasificacion">
            Ver clasificación
          </Link>
        </p>
      </section>

      <div className="grid grid-2">
        <section className="card">
          <h2>Próximos partidos</h2>
          {proximos.length === 0 ? (
            <p className="muted">No hay partidos pendientes.</p>
          ) : (
            proximos.map((m) => (
              <div className="matchrow" key={m.id}>
                <NombreEquipo team={m.homeTeam} label={m.homeLabel} />
                <span className="score pending">
                  {fmtFecha.format(m.date).replace(",", " ·")}
                </span>
                <NombreEquipo team={m.awayTeam} label={m.awayLabel} right />
                <span className="match-meta">
                  <span>{FASES[m.phase]}{m.grp ? ` · Grupo ${m.grp}` : ""}</span>
                  {m.venue && <span>📍 {m.venue.city}</span>}
                </span>
              </div>
            ))
          )}
          <p style={{ marginTop: "0.8rem" }}>
            <Link className="ver gold" href="/calendario">
              Ver calendario completo →
            </Link>
          </p>
        </section>

        <section className="card">
          <h2>Clasificación</h2>
          {top.length === 0 ? (
            <p className="muted">
              Todavía no hay participantes. <Link className="gold" href="/registro">¡Regístrate y sé el primero!</Link>
            </p>
          ) : (
            <div className="table-wrap">
              <table className="table">
                <thead>
                  <tr>
                    <th className="num">#</th>
                    <th>Participante</th>
                    <th>Campeón</th>
                    <th className="num">Pts</th>
                  </tr>
                </thead>
                <tbody>
                  {top.map((r, i) => (
                    <tr key={r.id}>
                      <td className="num">{i + 1}</td>
                      <td>
                        <Link href={`/porras/${r.id}`}>{r.name}</Link>
                      </td>
                      <td>{r.campeon ? `${r.campeon.flag} ${r.campeon.name}` : "—"}</td>
                      <td className="num gold">{r.desglose.total}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          <p style={{ marginTop: "0.8rem" }}>
            <Link className="ver gold" href="/porras">
              Ver todas las porras →
            </Link>
          </p>
        </section>
      </div>
    </>
  );
}
