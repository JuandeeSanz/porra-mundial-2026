import { prisma } from "./db";
import { calculaUsuario } from "./scoring";

/** Datos oficiales necesarios para puntuar (partidos, rondas, premios, Mejor 11). */
export async function getOficial() {
  const [matches, rounds, categorias, best11] = await Promise.all([
    prisma.match.findMany(),
    prisma.officialRound.findMany(),
    prisma.awardCategory.findMany(),
    prisma.best11Official.findMany(),
  ]);
  const matchesById = new Map(matches.map((m) => [m.id, m]));
  const rondas = new Map();
  for (const r of rounds) {
    if (!rondas.has(r.round)) rondas.set(r.round, new Set());
    rondas.get(r.round).add(r.teamId);
  }
  return {
    matchesById,
    rondas,
    categorias,
    best11: best11.map((b) => b.playerName),
  };
}

/**
 * Clasificacion completa: un registro por usuario con desglose de puntos
 * y resumen para las tarjetas (campeon elegido, nº de premios, Mejor 11, etc.).
 */
export async function getRanking() {
  const [users, oficial, teams] = await Promise.all([
    prisma.user.findMany({
      select: {
        id: true,
        name: true,
        matchPredictions: true,
        bracketPicks: true,
        awardPicks: true,
        best11Picks: true,
      },
      orderBy: { name: "asc" },
    }),
    getOficial(),
    prisma.team.findMany(),
  ]);
  const teamsById = new Map(teams.map((t) => [t.id, t]));

  const ranking = users.map((u) => {
    const desglose = calculaUsuario(u, oficial);
    const campeonPick = u.bracketPicks.find((p) => p.round === "CAMPEON");
    const campeon = campeonPick ? teamsById.get(campeonPick.teamId) || null : null;
    return {
      id: u.id,
      name: u.name,
      desglose,
      campeon: campeon ? { name: campeon.name, flag: campeon.flag } : null,
      tieneCuadro: u.bracketPicks.length > 0,
      numPremios: u.awardPicks.filter((p) => p.answer && p.answer.trim()).length,
      tiene11: u.best11Picks.filter((p) => p.playerName && p.playerName.trim()).length >= 11,
      numPartidos: u.matchPredictions.length,
    };
  });

  ranking.sort(
    (a, b) =>
      b.desglose.total - a.desglose.total ||
      b.desglose.exactos - a.desglose.exactos ||
      a.name.localeCompare(b.name)
  );
  return ranking;
}
