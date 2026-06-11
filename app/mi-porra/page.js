import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { getSessionUser } from "@/lib/auth";
import MiPorra from "@/components/MiPorra";

export const dynamic = "force-dynamic";

export default async function MiPorraPage() {
  const user = await getSessionUser();
  if (!user) redirect("/login?next=/mi-porra");

  const [matches, teams, categorias, config, predicciones, bracket, premios, best11] =
    await Promise.all([
      prisma.match.findMany({
        orderBy: [{ date: "asc" }, { number: "asc" }],
        include: { homeTeam: true, awayTeam: true },
      }),
      prisma.team.findMany({ orderBy: [{ grp: "asc" }, { id: "asc" }] }),
      prisma.awardCategory.findMany({ orderBy: { id: "asc" } }),
      prisma.config.findUnique({ where: { id: 1 } }),
      prisma.matchPrediction.findMany({ where: { userId: user.id } }),
      prisma.bracketPick.findMany({ where: { userId: user.id } }),
      prisma.awardPick.findMany({ where: { userId: user.id } }),
      prisma.best11Pick.findMany({ where: { userId: user.id } }),
    ]);

  const data = {
    userName: user.name,
    lockDate: config ? config.lockDate.toISOString() : null,
    matches: matches.map((m) => ({
      id: m.id,
      number: m.number,
      phase: m.phase,
      grp: m.grp,
      matchday: m.matchday,
      date: m.date.toISOString(),
      status: m.status,
      homeGoals: m.homeGoals,
      awayGoals: m.awayGoals,
      home: m.homeTeam
        ? { name: m.homeTeam.name, flag: m.homeTeam.flag }
        : { name: m.homeLabel || "Por definir", flag: "·" },
      away: m.awayTeam
        ? { name: m.awayTeam.name, flag: m.awayTeam.flag }
        : { name: m.awayLabel || "Por definir", flag: "·" },
    })),
    teams: teams.map((t) => ({ id: t.id, name: t.name, flag: t.flag, grp: t.grp })),
    categorias: categorias.map((c) => ({ id: c.id, name: c.name, description: c.description })),
    predicciones: predicciones.map((p) => ({
      matchId: p.matchId,
      homeGoals: p.homeGoals,
      awayGoals: p.awayGoals,
    })),
    bracket: bracket.map((b) => ({ round: b.round, teamId: b.teamId })),
    premios: premios.map((p) => ({ categoryId: p.categoryId, answer: p.answer })),
    best11: best11.map((b) => ({ slot: b.slot, position: b.position, playerName: b.playerName })),
  };

  return <MiPorra data={data} />;
}
