import { prisma } from "@/lib/db";
import { tablaGrupo } from "@/lib/scoring";

export const dynamic = "force-dynamic";

export default async function Grupos() {
  const [teams, matches] = await Promise.all([
    prisma.team.findMany({ orderBy: { id: "asc" } }),
    prisma.match.findMany({ where: { phase: "GRUPOS" } }),
  ]);

  const grupos = "ABCDEFGHIJKL".split("");

  return (
    <>
      <h1>Fase de grupos</h1>
      <p className="muted small">
        Pasan a dieciseisavos los dos primeros de cada grupo y los ocho mejores
        terceros. Las tablas se actualizan con los resultados oficiales.
      </p>
      <div className="grid grid-2">
        {grupos.map((g) => {
          const equipos = teams.filter((t) => t.grp === g);
          const partidos = matches.filter((m) => m.grp === g);
          const tabla = tablaGrupo(equipos, partidos);
          return (
            <section className="card" key={g}>
              <span className="plate">Grupo {g}</span>
              <div className="table-wrap">
                <table className="table">
                  <thead>
                    <tr>
                      <th>Equipo</th>
                      <th className="num">Pts</th>
                      <th className="num">PJ</th>
                      <th className="num">G</th>
                      <th className="num">E</th>
                      <th className="num">P</th>
                      <th className="num">GF</th>
                      <th className="num">GC</th>
                      <th className="num">DG</th>
                    </tr>
                  </thead>
                  <tbody>
                    {tabla.map((f, i) => (
                      <tr key={f.team.id} className={i < 2 ? "qualified" : ""}>
                        <td>
                          {f.team.flag} {f.team.name}
                        </td>
                        <td className="num gold">{f.pts}</td>
                        <td className="num">{f.pj}</td>
                        <td className="num">{f.g}</td>
                        <td className="num">{f.e}</td>
                        <td className="num">{f.p}</td>
                        <td className="num">{f.gf}</td>
                        <td className="num">{f.gc}</td>
                        <td className="num">{f.dg}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          );
        })}
      </div>
    </>
  );
}
