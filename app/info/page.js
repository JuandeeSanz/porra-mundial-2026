import { prisma } from "@/lib/db";
import { PUNTOS } from "@/lib/scoring";

export const dynamic = "force-dynamic";

const fmtFecha = new Intl.DateTimeFormat("es-ES", {
  day: "numeric",
  month: "long",
  hour: "2-digit",
  minute: "2-digit",
  timeZone: "Europe/Madrid",
});

export default async function Info() {
  const config = await prisma.config.findUnique({ where: { id: 1 } });

  return (
    <>
      <h1>Cómo funciona la porra</h1>

      <section className="card">
        <h2>Qué se pronostica</h2>
        <p>
          Cada participante rellena su porra en <strong>Mi porra</strong>: el marcador de
          los 104 partidos, el cuadro de eliminatorias (qué equipos llegan a cada ronda,
          quién es campeón y quién queda tercero), los premios individuales y su Mejor 11
          del torneo.
        </p>
        <p className="muted small">
          Las predicciones de cada partido se cierran cuando empieza ese partido. El
          cuadro, los premios y el Mejor 11 se cierran en la fecha límite global
          {config ? `: ${fmtFecha.format(config.lockDate)} (hora peninsular)` : ""}.
        </p>
      </section>

      <section className="card">
        <h2>Sistema de puntos</h2>
        <div className="table-wrap">
          <table className="table">
            <tbody>
              <tr>
                <td>Marcador exacto de un partido</td>
                <td className="num gold">{PUNTOS.EXACTO} pts</td>
              </tr>
              <tr>
                <td>Acertar el resultado (1X2) sin marcador exacto</td>
                <td className="num gold">{PUNTOS.RESULTADO} pt</td>
              </tr>
              <tr>
                <td>Equipo acertado en dieciseisavos</td>
                <td className="num gold">{PUNTOS.RONDAS.DIECISEISAVOS} pt</td>
              </tr>
              <tr>
                <td>Equipo acertado en octavos</td>
                <td className="num gold">{PUNTOS.RONDAS.OCTAVOS} pts</td>
              </tr>
              <tr>
                <td>Equipo acertado en cuartos</td>
                <td className="num gold">{PUNTOS.RONDAS.CUARTOS} pts</td>
              </tr>
              <tr>
                <td>Equipo acertado en semifinales</td>
                <td className="num gold">{PUNTOS.RONDAS.SEMIFINAL} pts</td>
              </tr>
              <tr>
                <td>Finalista acertado</td>
                <td className="num gold">{PUNTOS.RONDAS.FINALISTA} pts</td>
              </tr>
              <tr>
                <td>Campeón acertado</td>
                <td className="num gold">{PUNTOS.RONDAS.CAMPEON} pts</td>
              </tr>
              <tr>
                <td>Tercer puesto acertado</td>
                <td className="num gold">{PUNTOS.RONDAS.TERCERO} pts</td>
              </tr>
              <tr>
                <td>Cada premio acertado (Balón de Oro, Bota de Oro…)</td>
                <td className="num gold">{PUNTOS.PREMIO} pts</td>
              </tr>
              <tr>
                <td>Cada jugador acertado del Mejor 11 oficial</td>
                <td className="num gold">{PUNTOS.MEJOR11} pts</td>
              </tr>
            </tbody>
          </table>
        </div>
        <p className="muted small">
          En caso de empate a puntos en la clasificación, gana quien tenga más marcadores
          exactos.
        </p>
      </section>

      <section className="card">
        <h2>Detalles y letra pequeña</h2>
        <p>
          En las eliminatorias se puntúa el marcador final del partido tal y como lo
          registre el administrador (si hay prórroga, el marcador tras la prórroga). Los
          premios se comparan ignorando mayúsculas y tildes, así que no te preocupes por
          escribir «Mbappé» o «mbappe».
        </p>
        <p>
          Las porras de los demás son visibles, pero sus predicciones de un partido solo
          se muestran cuando ese partido ya ha empezado, y su cuadro, premios y Mejor 11
          solo a partir de la fecha límite. Nada de copiar 😉.
        </p>
        <p className="muted small">
          Los horarios y sedes del calendario son orientativos: la persona administradora
          puede ajustarlos desde el panel de administración, además de cargar resultados,
          marcar los clasificados de cada ronda, los premios oficiales y el Mejor 11.
        </p>
      </section>
    </>
  );
}
