import Link from "next/link";
import { getRanking } from "@/lib/ranking";

export const dynamic = "force-dynamic";

export default async function Porras() {
  const ranking = await getRanking();

  return (
    <>
      <h1>Porras</h1>
      <p className="muted small">
        Las porras de todos los participantes. Toca una para verla al detalle.
      </p>
      {ranking.length === 0 ? (
        <div className="card">
          <p className="muted">
            Todavía no hay porras.{" "}
            <Link className="gold" href="/registro">
              Regístrate
            </Link>{" "}
            y rellena la tuya.
          </p>
        </div>
      ) : (
        <div className="grid grid-3">
          {ranking.map((r, i) => (
            <Link className="porra-card" href={`/porras/${r.id}`} key={r.id}>
              <div className="top">
                <span className="nombre">
                  {i + 1}. {r.name}
                </span>
                <span className="pts">{r.desglose.total} pts</span>
              </div>
              <ul>
                <li>
                  🏆 Campeón:{" "}
                  {r.campeon ? `${r.campeon.flag} ${r.campeon.name}` : "sin elegir"}
                </li>
                <li>🗺️ Cuadro: {r.tieneCuadro ? "✓" : "sin rellenar"}</li>
                <li>🏅 {r.numPremios} premios</li>
                <li>⭐ Mejor 11: {r.tiene11 ? "✓" : "sin completar"}</li>
                <li>⚽ {r.numPartidos} partidos pronosticados</li>
              </ul>
              <span className="ver">Ver porra →</span>
            </Link>
          ))}
        </div>
      )}
    </>
  );
}
