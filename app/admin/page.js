import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { getSessionUser } from "@/lib/auth";
import Admin from "@/components/Admin";

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  const user = await getSessionUser();
  if (!user) redirect("/login?next=/admin");
  if (!user.isAdmin) redirect("/mi-porra");

  const [matches, teams, venues, users, rounds, categorias, best11, config] =
    await Promise.all([
      prisma.match.findMany({
        orderBy: [{ date: "asc" }, { number: "asc" }],
        include: { homeTeam: true, awayTeam: true },
      }),
      prisma.team.findMany({ orderBy: [{ grp: "asc" }, { name: "asc" }] }),
      prisma.venue.findMany({ orderBy: { id: "asc" } }),
      prisma.user.findMany({
        orderBy: { createdAt: "asc" },
        select: { id: true, name: true, email: true, isAdmin: true },
      }),
      prisma.officialRound.findMany(),
      prisma.awardCategory.findMany({ orderBy: { id: "asc" } }),
      prisma.best11Official.findMany({ orderBy: { slot: "asc" } }),
      prisma.config.findUnique({ where: { id: 1 } }),
    ]);

  const data = {
    miId: user.id,
    config: config
      ? { title: config.title, lockDate: config.lockDate.toISOString() }
      : { title: "Porra Mundial 2026", lockDate: null },
    matches: matches.map((m) => ({
      id: m.id,
      number: m.number,
      phase: m.phase,
      grp: m.grp,
      date: m.date.toISOString(),
      venueId: m.venueId,
      homeTeamId: m.homeTeamId,
      awayTeamId: m.awayTeamId,
      homeName: m.homeTeam ? m.homeTeam.name : m.homeLabel || "Por definir",
      awayName: m.awayTeam ? m.awayTeam.name : m.awayLabel || "Por definir",
      homeFlag: m.homeTeam ? m.homeTeam.flag : "·",
      awayFlag: m.awayTeam ? m.awayTeam.flag : "·",
      homeGoals: m.homeGoals,
      awayGoals: m.awayGoals,
      note: m.note,
      status: m.status,
    })),
    teams: teams.map((t) => ({ id: t.id, name: t.name, flag: t.flag, grp: t.grp })),
    venues: venues.map((v) => ({ id: v.id, name: v.name, city: v.city })),
    users,
    rounds: rounds.map((r) => ({ round: r.round, teamId: r.teamId })),
    categorias: categorias.map((c) => ({
      id: c.id,
      name: c.name,
      description: c.description,
      officialAnswer: c.officialAnswer,
    })),
    best11: best11.map((b) => ({ slot: b.slot, position: b.position, playerName: b.playerName })),
  };

  return <Admin data={data} />;
}
