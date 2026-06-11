/** Sistema de puntos de la porra. Cambia los valores y redespliega si quieres otras reglas. */
export const PUNTOS = {
  RESULTADO: 1, // acertar 1X2
  EXACTO: 3, // acertar el marcador exacto (incluye el punto de resultado)
  RONDAS: {
    DIECISEISAVOS: 1,
    OCTAVOS: 2,
    CUARTOS: 3,
    SEMIFINAL: 5,
    FINALISTA: 8,
    CAMPEON: 15,
    TERCERO: 5,
  },
  PREMIO: 5, // por cada premio acertado
  MEJOR11: 2, // por cada jugador del Mejor 11 oficial acertado
};

export const RONDAS = [
  { key: "DIECISEISAVOS", nombre: "Dieciseisavos", max: 32 },
  { key: "OCTAVOS", nombre: "Octavos", max: 16 },
  { key: "CUARTOS", nombre: "Cuartos", max: 8 },
  { key: "SEMIFINAL", nombre: "Semifinales", max: 4 },
  { key: "FINALISTA", nombre: "Finalistas", max: 2 },
  { key: "CAMPEON", nombre: "Campeón", max: 1 },
  { key: "TERCERO", nombre: "Tercer puesto", max: 1 },
];

export const FASES = {
  GRUPOS: "Fase de grupos",
  DIECISEISAVOS: "Dieciseisavos",
  OCTAVOS: "Octavos",
  CUARTOS: "Cuartos",
  SEMIFINAL: "Semifinales",
  TERCER_PUESTO: "Tercer puesto",
  FINAL: "Final",
};

export const POSICIONES_11 = [
  "POR", "DEF", "DEF", "DEF", "DEF", "MED", "MED", "MED", "DEL", "DEL", "DEL",
];

export function normaliza(s) {
  return String(s || "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9 ]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function signo(a, b) {
  if (a > b) return 1;
  if (a < b) return -1;
  return 0;
}

/** Puntos de una prediccion frente a un partido finalizado. */
export function puntosPartido(pred, match) {
  if (!match || match.status !== "FINALIZADO") return 0;
  if (match.homeGoals == null || match.awayGoals == null) return 0;
  if (pred.homeGoals === match.homeGoals && pred.awayGoals === match.awayGoals) {
    return PUNTOS.EXACTO;
  }
  if (signo(pred.homeGoals, pred.awayGoals) === signo(match.homeGoals, match.awayGoals)) {
    return PUNTOS.RESULTADO;
  }
  return 0;
}

/**
 * Calcula el desglose de puntos de un usuario.
 * userData: { matchPredictions, bracketPicks, awardPicks, best11Picks }
 * oficial: {
 *   matchesById: Map(id -> match),
 *   rondas: Map(round -> Set(teamId)),
 *   categorias: [{ id, officialAnswer }],
 *   best11: [playerName, ...]  (oficial)
 * }
 */
export function calculaUsuario(userData, oficial) {
  let partidos = 0;
  let exactos = 0;
  let resultados = 0;
  for (const pred of userData.matchPredictions || []) {
    const match = oficial.matchesById.get(pred.matchId);
    const pts = puntosPartido(pred, match);
    partidos += pts;
    if (pts === PUNTOS.EXACTO) exactos++;
    else if (pts === PUNTOS.RESULTADO) resultados++;
  }

  let cuadro = 0;
  for (const pick of userData.bracketPicks || []) {
    const set = oficial.rondas.get(pick.round);
    if (set && set.has(pick.teamId)) {
      cuadro += PUNTOS.RONDAS[pick.round] || 0;
    }
  }

  let premios = 0;
  const respuestas = new Map(
    (userData.awardPicks || []).map((p) => [p.categoryId, normaliza(p.answer)])
  );
  for (const cat of oficial.categorias || []) {
    if (!cat.officialAnswer) continue;
    const mia = respuestas.get(cat.id);
    if (!mia) continue;
    const validas = cat.officialAnswer.split("|").map(normaliza).filter(Boolean);
    if (validas.includes(mia)) premios += PUNTOS.PREMIO;
  }

  let mejor11 = 0;
  const oficiales = (oficial.best11 || []).map(normaliza).filter(Boolean);
  const mias = (userData.best11Picks || []).map((p) => normaliza(p.playerName)).filter(Boolean);
  const usadas = new Set();
  for (const nombre of oficiales) {
    const idx = mias.findIndex((m, i) => !usadas.has(i) && m === nombre);
    if (idx >= 0) {
      usadas.add(idx);
      mejor11 += PUNTOS.MEJOR11;
    }
  }

  return {
    partidos,
    exactos,
    resultados,
    cuadro,
    premios,
    mejor11,
    total: partidos + cuadro + premios + mejor11,
  };
}

/** Clasificacion de un grupo a partir de los partidos finalizados. */
export function tablaGrupo(equipos, partidos) {
  const filas = new Map(
    equipos.map((t) => [
      t.id,
      { team: t, pj: 0, g: 0, e: 0, p: 0, gf: 0, gc: 0, dg: 0, pts: 0 },
    ])
  );
  for (const m of partidos) {
    if (m.status !== "FINALIZADO" || m.homeGoals == null || m.awayGoals == null) continue;
    const local = filas.get(m.homeTeamId);
    const visita = filas.get(m.awayTeamId);
    if (!local || !visita) continue;
    local.pj++; visita.pj++;
    local.gf += m.homeGoals; local.gc += m.awayGoals;
    visita.gf += m.awayGoals; visita.gc += m.homeGoals;
    if (m.homeGoals > m.awayGoals) { local.g++; visita.p++; local.pts += 3; }
    else if (m.homeGoals < m.awayGoals) { visita.g++; local.p++; visita.pts += 3; }
    else { local.e++; visita.e++; local.pts++; visita.pts++; }
  }
  const lista = [...filas.values()];
  for (const f of lista) f.dg = f.gf - f.gc;
  lista.sort(
    (a, b) =>
      b.pts - a.pts || b.dg - a.dg || b.gf - a.gf || a.team.name.localeCompare(b.team.name)
  );
  return lista;
}
