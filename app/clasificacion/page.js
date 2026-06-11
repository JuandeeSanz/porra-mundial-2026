import Link from "next/link";
import { getRanking } from "@/lib/ranking";

export const dynamic = "force-dynamic";

export default async function Clasificacion() {
  const ranking = await getRanking();

  return (
    <>
      <h1>Clasificación</h1>
      <p className="muted small">
        Total = partidos + cuadro + premios + Mejor 11. Desempate: más marcadores exactos.
      </p>
      <div className="card">
        {ranking.length === 0 ? (
          <p className="muted">
            Todavía no hay participantes.{" "}
            <Link className="gold" href="/registro">
              Crea tu cuenta
            </Link>{" "}
            y rellena tu porra.
          </p>
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th className="num">#</th>
                  <th>Participante</th>
                  <th className="num">Partidos</th>
                  <th className="num">Exactos</th>
                  <th className="num">Cuadro</th>
                  <th className="num">Premios</th>
                  <th className="num">Mejor 11</th>
                  <th className="num">Total</th>
                </tr>
              </thead>
              <tbody>
                {ranking.map((r, i) => (
                  <tr key={r.id} className={i === 0 ? "qualified" : ""}>
                    <td className="num">{i + 1}</td>
                    <td>
                      <Link href={`/porras/${r.id}`}>
                        {i === 0 ? "🏆 " : ""}
                        {r.name}
                      </Link>
                    </td>
                    <td className="num">{r.desglose.partidos}</td>
                    <td className="num">{r.desglose.exactos}</td>
                    <td className="num">{r.desglose.cuadro}</td>
                    <td className="num">{r.desglose.premios}</td>
                    <td className="num">{r.desglose.mejor11}</td>
                    <td className="num gold">{r.desglose.total}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </>
  );
}
