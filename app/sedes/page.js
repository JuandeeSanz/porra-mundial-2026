import { prisma } from "@/lib/db";

export const dynamic = "force-dynamic";

const BANDERA = { "México": "🇲🇽", "Canadá": "🇨🇦", "Estados Unidos": "🇺🇸" };

export default async function Sedes() {
  const venues = await prisma.venue.findMany({ orderBy: { id: "asc" } });
  const paises = ["México", "Canadá", "Estados Unidos"];

  return (
    <>
      <h1>Sedes</h1>
      <p className="muted small">
        16 estadios en tres países organizan el primer Mundial de 48 selecciones.
      </p>
      <div className="grid grid-3">
        {paises.map((pais) => (
          <section className="card" key={pais}>
            <span className="plate">
              {BANDERA[pais]} {pais}
            </span>
            {venues
              .filter((v) => v.country === pais)
              .map((v) => (
                <div className="matchrow" key={v.id}>
                  <span className="team">
                    <span className="name">{v.name}</span>
                  </span>
                  <span />
                  <span className="team right">
                    <span className="muted small">{v.city}</span>
                  </span>
                </div>
              ))}
          </section>
        ))}
      </div>
    </>
  );
}
