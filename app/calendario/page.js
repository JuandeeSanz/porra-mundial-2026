import { prisma } from "@/lib/db";
import { FASES } from "@/lib/scoring";

export const dynamic = "force-dynamic";

const fmtDia = new Intl.DateTimeFormat("es-ES", {
  weekday: "long",
  day: "numeric",
  month: "long",
  timeZone: "Europe/Madrid",
});
const fmtHora = new Intl.DateTimeFormat("es-ES", {
  hour: "2-digit",
  minute: "2-digit",
  timeZone: "Europe/Madrid",
});

function Equipo({ team, label, right }) {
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

export default async function Calendario() {
  const matches = await prisma.match.findMany({
    orderBy: [{ date: "asc" }, { number: "asc" }],
    include: { homeTeam: true, awayTeam: true, venue: true },
  });

  // Agrupar por día (zona horaria de España)
  const dias = new Map();
  for (const m of matches) {
    const clave = fmtDia.format(m.date);
    if (!dias.has(clave)) dias.set(clave, []);
    dias.get(clave).push(m);
  }

  return (
    <>
      <h1>Calendario</h1>
      <p className="muted small">
        104 partidos · horas en horario peninsular español. Los horarios y sedes son
        orientativos y el administrador puede ajustarlos.
      </p>

      {[...dias.entries()].map(([dia, lista]) => (
        <section className="card" key={dia}>
          <h3 style={{ textTransform: "capitalize" }}>{dia}</h3>
          {lista.map((m) => (
            <div className="matchrow" key={m.id}>
              <Equipo team={m.homeTeam} label={m.homeLabel} />
              {m.status === "FINALIZADO" ? (
                <span className="score">
                  {m.homeGoals} - {m.awayGoals}
                </span>
              ) : (
                <span className="score pending">{fmtHora.format(m.date)}</span>
              )}
              <Equipo team={m.awayTeam} label={m.awayLabel} right />
              <span className="match-meta">
                <span>
                  P{m.number} · {FASES[m.phase]}
                  {m.grp ? ` · Grupo ${m.grp}` : ""}
                  {m.matchday ? ` · J${m.matchday}` : ""}
                </span>
                {m.venue && (
                  <span>
                    📍 {m.venue.name}, {m.venue.city}
                  </span>
                )}
                {m.note && <span className="gold">{m.note}</span>}
              </span>
            </div>
          ))}
        </section>
      ))}
    </>
  );
}
