import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { getOficial } from "@/lib/ranking";
import { calculaUsuario, puntosPartido, RONDAS, FASES, PUNTOS } from "@/lib/scoring";

export const dynamic = "force-dynamic";

const fmtFecha = new Intl.DateTimeFormat("es-ES", {
  day: "numeric",
  month: "short",
  hour: "2-digit",
  minute: "2-digit",
  timeZone: "Europe/Madrid",
});

export default async function PorraDetalle({ params }) {
  const id = Number(params.id);
  if (!id) notFound();

  const [usuario, session, config, matches, teams, categorias, oficial] = await Promise.all([
    prisma.user.findUnique({
      where: { id },
      select: {
        id: true,
        name: true,
        matchPredictions: true,
        bracketPicks: true,
        awardPicks: true,
        best11Picks: true,
      },
    }),
    getSession(),
    prisma.config.findUnique({ where: { id: 1 } }),
    prisma.match.findMany({
      orderBy: [{ date: "asc" }, { number: "asc" }],
      include: { homeTeam: true, awayTeam: true },
    }),
    prisma.team.findMany(),
    prisma.awardCategory.findMany({ orderBy: { id: "asc" } }),
    getOficial(),
  ]);
  if (!usuario) notFound();

  const ahora = new Date();
  const esMia = session && Number(session.uid) === usuario.id;
  const cerrada = config ? ahora >= config.lockDate : false;
  const verSecciones = esMia || cerrada; // cuadro, premios y Mejor 11 ajenos: solo tras el cierre

  const desglose = calculaUsuario(usuario, oficial);
  const teamsById = new Map(teams.map((t) => [t.id, t]));
  const predPorPartido = new Map(usuario.matchPredictions.map((p) => [p.matchId, p]));

  const picksPorRonda = new Map();
  for (const p of usuario.bracketPicks) {
    if (!picksPorRonda.has(p.round)) picksPorRonda.set(p.round, []);
    const t = teamsById.get(p.teamId);
    if (t) picksPorRonda.get(p.round).push({ team: t, hit: oficial.rondas.get(p.round)?.has(p.teamId) });
  }

  const respuestas = new Map(usuario.awardPicks.map((p) => [p.categoryId, p.answer]));
  const best11 = [...usuario.best11Picks].sort((a, b) => a.slot - b.slot);
  const partidosConPick = matches.filter((m) => predPorPartido.has(m.id));

  return (
    <>
      <h1>Porra de {usuario.name}</h1>
      <p>
        <span className="badge gold">{desglose.total} pts</span>{" "}
        <span className="badge">⚽ partidos {desglose.partidos}</span>{" "}
        <span className="badge">🗺️ cuadro {desglose.cuadro}</span>{" "}
        <span className="badge">🏅 premios {desglose.premios}</span>{" "}
        <span className="badge">⭐ Mejor 11 {desglose.mejor11}</span>
      </p>
      {!verSecciones && (
        <div className="banner">
          El cuadro, los premios y el Mejor 11 de otros participantes se muestran cuando
          se cierra la porra. Las predicciones de cada partido, cuando ese partido empieza.
        </div>
      )}

      <section className="card">
        <h2>Cuadro</h2>
        {!verSecciones ? (
          <p className="muted">🔒 Oculto hasta el cierre de la porra.</p>
        ) : usuario.bracketPicks.length === 0 ? (
          <p className="muted">Sin rellenar.</p>
        ) : (
          <div className="bracket">
            {RONDAS.map((r) => {
              const lista = (picksPorRonda.get(r.key) || []).sort((a, b) =>
                a.team.name.localeCompare(b.team.name)
              );
              return (
                <div className="col" key={r.key}>
                  <h3>{r.nombre}</h3>
                  {lista.length === 0 ? (
                    <p className="muted small">—</p>
                  ) : (
                    lista.map(({ team, hit }) => (
                      <div className={`chip${hit ? " hit" : ""}`} key={team.id}>
                        {team.flag} {team.name}
                        {hit ? " ✓" : ""}
                      </div>
                    ))
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>

      <section className="card">
        <h2>Premios</h2>
        {!verSecciones ? (
          <p className="muted">🔒 Oculto hasta el cierre de la porra.</p>
        ) : (
          <div className="table-wrap">
            <table className="table">
              <tbody>
                {categorias.map((c) => {
                  const respuesta = respuestas.get(c.id);
                  const oficialCat = oficial.categorias.find((x) => x.id === c.id);
                  return (
                    <tr key={c.id}>
                      <td>{c.name}</td>
                      <td>{respuesta || <span className="muted">—</span>}</td>
                      <td className="muted small">
                        {oficialCat?.officialAnswer
                          ? `Oficial: ${oficialCat.officialAnswer.split("|")[0]}`
                          : ""}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="card">
        <h2>Mejor 11</h2>
        {!verSecciones ? (
          <p className="muted">🔒 Oculto hasta el cierre de la porra.</p>
        ) : best11.length === 0 ? (
          <p className="muted">Sin rellenar.</p>
        ) : (
          <p>
            {best11.map((p) => (
              <span className="chip" key={p.slot}>
                <span className="muted small">{p.position}</span> {p.playerName}
              </span>
            ))}
          </p>
        )}
      </section>

      <section className="card">
        <h2>Partidos pronosticados ({partidosConPick.length})</h2>
        {partidosConPick.length === 0 ? (
          <p className="muted">Sin pronósticos todavía.</p>
        ) : (
          partidosConPick.map((m) => {
            const pred = predPorPartido.get(m.id);
            const visible = esMia || m.date <= ahora;
            const pts = visible ? puntosPartido(pred, m) : 0;
            return (
              <div className="matchrow" key={m.id}>
                <span className="team">
                  <span className="flag">{m.homeTeam ? m.homeTeam.flag : "·"}</span>
                  <span className="name">
                    {m.homeTeam ? m.homeTeam.name : m.homeLabel || "Por definir"}
                  </span>
                </span>
                <span className={`score${visible ? "" : " pending"}`}>
                  {visible ? `${pred.homeGoals} - ${pred.awayGoals}` : "🔒"}
                </span>
                <span className="team right">
                  <span className="name">
                    {m.awayTeam ? m.awayTeam.name : m.awayLabel || "Por definir"}
                  </span>
                  <span className="flag">{m.awayTeam ? m.awayTeam.flag : "·"}</span>
                </span>
                <span className="match-meta">
                  <span>
                    P{m.number} · {FASES[m.phase]}
                    {m.grp ? ` · Grupo ${m.grp}` : ""} · {fmtFecha.format(m.date)}
                  </span>
                  {m.status === "FINALIZADO" && (
                    <span>
                      Resultado: {m.homeGoals}-{m.awayGoals}
                    </span>
                  )}
                  {visible && m.status === "FINALIZADO" && (
                    <span className={pts > 0 ? "green" : "muted"}>
                      {pts === PUNTOS.EXACTO
                        ? `+${pts} exacto`
                        : pts === PUNTOS.RESULTADO
                        ? `+${pts} resultado`
                        : "0 pts"}
                    </span>
                  )}
                </span>
              </div>
            );
          })
        )}
      </section>

      <p>
        <Link className="gold" href="/porras">
          ← Volver a todas las porras
        </Link>
      </p>
    </>
  );
}
