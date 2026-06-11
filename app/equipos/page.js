import { prisma } from "@/lib/db";

export const dynamic = "force-dynamic";

export default async function Equipos() {
  const teams = await prisma.team.findMany({ orderBy: { id: "asc" } });
  const grupos = "ABCDEFGHIJKL".split("");

  return (
    <>
      <h1>Las 48 selecciones</h1>
      <p className="muted small">
        Grupos definitivos tras el sorteo de Washington y las repescas de marzo de 2026.
      </p>
      <div className="grid grid-3">
        {grupos.map((g) => (
          <section className="card" key={g}>
            <span className="plate">Grupo {g}</span>
            {teams
              .filter((t) => t.grp === g)
              .map((t) => (
                <div className="matchrow" key={t.id}>
                  <span className="team">
                    <span className="flag">{t.flag}</span>
                    <span className="name">{t.name}</span>
                  </span>
                  <span />
                  <span className="team right">
                    <span className="muted small">{t.code}</span>
                  </span>
                </div>
              ))}
          </section>
        ))}
      </div>
    </>
  );
}
