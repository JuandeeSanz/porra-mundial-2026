/* Seed de la Porra Mundial 2026.
 * Carga: 48 selecciones (grupos definitivos tras las repescas de marzo 2026),
 * 16 sedes, 104 partidos (72 de grupos + 32 de eliminatorias), 9 premios y la configuracion.
 *
 * NOTA: los horarios y sedes de los partidos son aproximados. Ajustalos cuando
 * quieras desde el panel de administracion (/admin), igual que en la web original.
 */
const { PrismaClient } = require("@prisma/client");
const prisma = new PrismaClient();

// [nombre, codigo, bandera, grupo] — orden dentro del grupo segun bombos del sorteo
const TEAMS = [
  ["México", "MEX", "🇲🇽", "A"], ["Sudáfrica", "RSA", "🇿🇦", "A"], ["Corea del Sur", "KOR", "🇰🇷", "A"], ["Chequia", "CZE", "🇨🇿", "A"],
  ["Canadá", "CAN", "🇨🇦", "B"], ["Suiza", "SUI", "🇨🇭", "B"], ["Catar", "QAT", "🇶🇦", "B"], ["Bosnia y Herzegovina", "BIH", "🇧🇦", "B"],
  ["Brasil", "BRA", "🇧🇷", "C"], ["Marruecos", "MAR", "🇲🇦", "C"], ["Escocia", "SCO", "🏴󠁧󠁢󠁳󠁣󠁴󠁿", "C"], ["Haití", "HAI", "🇭🇹", "C"],
  ["Estados Unidos", "USA", "🇺🇸", "D"], ["Paraguay", "PAR", "🇵🇾", "D"], ["Australia", "AUS", "🇦🇺", "D"], ["Turquía", "TUR", "🇹🇷", "D"],
  ["Alemania", "GER", "🇩🇪", "E"], ["Ecuador", "ECU", "🇪🇨", "E"], ["Costa de Marfil", "CIV", "🇨🇮", "E"], ["Curazao", "CUW", "🇨🇼", "E"],
  ["Países Bajos", "NED", "🇳🇱", "F"], ["Japón", "JPN", "🇯🇵", "F"], ["Túnez", "TUN", "🇹🇳", "F"], ["Suecia", "SWE", "🇸🇪", "F"],
  ["Bélgica", "BEL", "🇧🇪", "G"], ["Irán", "IRN", "🇮🇷", "G"], ["Egipto", "EGY", "🇪🇬", "G"], ["Nueva Zelanda", "NZL", "🇳🇿", "G"],
  ["España", "ESP", "🇪🇸", "H"], ["Uruguay", "URU", "🇺🇾", "H"], ["Arabia Saudí", "KSA", "🇸🇦", "H"], ["Cabo Verde", "CPV", "🇨🇻", "H"],
  ["Francia", "FRA", "🇫🇷", "I"], ["Senegal", "SEN", "🇸🇳", "I"], ["Noruega", "NOR", "🇳🇴", "I"], ["Irak", "IRQ", "🇮🇶", "I"],
  ["Argentina", "ARG", "🇦🇷", "J"], ["Austria", "AUT", "🇦🇹", "J"], ["Argelia", "ALG", "🇩🇿", "J"], ["Jordania", "JOR", "🇯🇴", "J"],
  ["Portugal", "POR", "🇵🇹", "K"], ["Colombia", "COL", "🇨🇴", "K"], ["Uzbekistán", "UZB", "🇺🇿", "K"], ["RD Congo", "COD", "🇨🇩", "K"],
  ["Inglaterra", "ENG", "🏴󠁧󠁢󠁥󠁮󠁧󠁿", "L"], ["Croacia", "CRO", "🇭🇷", "L"], ["Ghana", "GHA", "🇬🇭", "L"], ["Panamá", "PAN", "🇵🇦", "L"],
];

// [nombre, ciudad, pais]
const VENUES = [
  ["Estadio Azteca", "Ciudad de México", "México"],
  ["Estadio Akron", "Guadalajara", "México"],
  ["Estadio BBVA", "Monterrey", "México"],
  ["BMO Field", "Toronto", "Canadá"],
  ["BC Place", "Vancouver", "Canadá"],
  ["Mercedes-Benz Stadium", "Atlanta", "Estados Unidos"],
  ["Gillette Stadium", "Boston", "Estados Unidos"],
  ["AT&T Stadium", "Dallas", "Estados Unidos"],
  ["NRG Stadium", "Houston", "Estados Unidos"],
  ["Arrowhead Stadium", "Kansas City", "Estados Unidos"],
  ["SoFi Stadium", "Los Ángeles", "Estados Unidos"],
  ["Hard Rock Stadium", "Miami", "Estados Unidos"],
  ["MetLife Stadium", "Nueva York / Nueva Jersey", "Estados Unidos"],
  ["Lincoln Financial Field", "Filadelfia", "Estados Unidos"],
  ["Levi's Stadium", "San Francisco", "Estados Unidos"],
  ["Lumen Field", "Seattle", "Estados Unidos"],
];

// Dia de junio de cada jornada por grupo (aproximado, editable en /admin)
const JORNADAS = {
  A: [11, 18, 24], B: [12, 18, 24], C: [13, 19, 25], D: [12, 19, 25],
  E: [14, 20, 25], F: [14, 20, 26], G: [15, 21, 26], H: [15, 21, 26],
  I: [16, 22, 27], J: [16, 22, 27], K: [17, 23, 27], L: [17, 23, 27],
};

const AWARDS = [
  ["Balón de Oro", "Mejor jugador del torneo"],
  ["Bota de Oro", "Máximo goleador del torneo"],
  ["Guante de Oro", "Mejor portero del torneo"],
  ["Mejor jugador joven", "Mejor jugador sub-21"],
  ["Máximo asistente", "Jugador con más asistencias"],
  ["Selección revelación", "El equipo que más sorprenda"],
  ["Premio al Juego Limpio", "Selección con mejor fair play"],
  ["MVP de la final", "Mejor jugador de la final"],
  ["Mejor gol del torneo", "Autor del mejor gol"],
];

function fechaUTC(dia, hora, mes = 6) {
  const mm = String(mes).padStart(2, "0");
  const dd = String(dia).padStart(2, "0");
  const hh = String(hora).padStart(2, "0");
  return new Date(`2026-${mm}-${dd}T${hh}:00:00.000Z`);
}

async function main() {
  const yaHayEquipos = (await prisma.team.count()) > 0;

  // Configuracion (cierre de cuadro/premios/Mejor 11: ajustalo en /admin)
  await prisma.config.upsert({
    where: { id: 1 },
    update: {},
    create: { id: 1, title: "Porra Mundial 2026", lockDate: fechaUTC(11, 19) },
  });

  if ((await prisma.awardCategory.count()) === 0) {
    await prisma.awardCategory.createMany({
      data: AWARDS.map(([name, description]) => ({ name, description })),
    });
    console.log("✔ 9 premios creados");
  }

  if (yaHayEquipos) {
    console.log("La base de datos ya tiene equipos: no se vuelve a sembrar el calendario.");
    return;
  }

  // Sedes
  const venueId = {};
  for (const [name, city, country] of VENUES) {
    const v = await prisma.venue.create({ data: { name, city, country } });
    venueId[name] = v.id;
  }
  const venueIds = VENUES.map(([name]) => venueId[name]);
  console.log("✔ 16 sedes creadas");

  // Equipos
  const teamId = {};
  for (const [name, code, flag, grp] of TEAMS) {
    const t = await prisma.team.create({ data: { name, code, flag, grp } });
    teamId[code] = t.id;
  }
  console.log("✔ 48 selecciones creadas");

  // ---- Fase de grupos: 72 partidos ----
  // Patron de emparejamientos con equipos [t1,t2,t3,t4]:
  // J1: t1-t2, t3-t4 · J2: t4-t2, t1-t3 · J3: t4-t1, t2-t3 (simultaneos)
  const grupos = "ABCDEFGHIJKL".split("");
  const porGrupo = {};
  for (const [name, code, , grp] of TEAMS) {
    (porGrupo[grp] = porGrupo[grp] || []).push(code);
  }

  let numero = 1;
  let vcursor = 0;
  const partidos = [];
  const pushGrupo = (grp, jornada, homeCode, awayCode, dia, hora, venueName) => {
    partidos.push({
      number: numero++,
      phase: "GRUPOS",
      grp,
      matchday: jornada,
      date: fechaUTC(dia, hora),
      venueId: venueName ? venueId[venueName] : venueIds[vcursor++ % venueIds.length],
      homeTeamId: teamId[homeCode],
      awayTeamId: teamId[awayCode],
    });
  };

  for (let jornada = 1; jornada <= 3; jornada++) {
    for (const grp of grupos) {
      const [t1, t2, t3, t4] = porGrupo[grp];
      const dia = JORNADAS[grp][jornada - 1];
      if (jornada === 1) {
        if (grp === "A") {
          pushGrupo(grp, 1, t1, t2, dia, 19, "Estadio Azteca");
          pushGrupo(grp, 1, t3, t4, dia, 23, "Estadio Akron");
        } else {
          pushGrupo(grp, 1, t1, t2, dia, 18);
          pushGrupo(grp, 1, t3, t4, dia, 22);
        }
      } else if (jornada === 2) {
        pushGrupo(grp, 2, t4, t2, dia, 18);
        pushGrupo(grp, 2, t1, t3, dia, 22);
      } else {
        pushGrupo(grp, 3, t4, t1, dia, 20);
        pushGrupo(grp, 3, t2, t3, dia, 20);
      }
    }
  }

  // ---- Eliminatorias: 32 partidos con cruces por definir ----
  const pushKO = (phase, dia, hora, mes, homeLabel, awayLabel, venueName) => {
    partidos.push({
      number: numero++,
      phase,
      date: fechaUTC(dia, hora, mes),
      venueId: venueName ? venueId[venueName] : venueIds[vcursor++ % venueIds.length],
      homeLabel,
      awayLabel,
    });
  };

  // Dieciseisavos (73-88): 28 jun - 3 jul
  const fechas16 = [
    [28, 16, 6], [28, 20, 6], [29, 0, 6], [29, 16, 6], [29, 20, 6], [30, 0, 6],
    [30, 16, 6], [30, 20, 6], [1, 0, 7], [1, 16, 7], [1, 20, 7], [2, 0, 7],
    [2, 16, 7], [2, 20, 7], [3, 16, 7], [3, 20, 7],
  ];
  fechas16.forEach(([d, h, m]) => {
    pushKO("DIECISEISAVOS", d, h, m, "Clasificado fase de grupos", "Clasificado fase de grupos");
  });

  // Octavos (89-96): 4-7 jul
  const fechas8 = [[4, 16], [4, 20], [5, 16], [5, 20], [6, 16], [6, 20], [7, 16], [7, 20]];
  fechas8.forEach(([d, h], i) => {
    pushKO("OCTAVOS", d, h, 7, `Ganador P${73 + i * 2}`, `Ganador P${74 + i * 2}`);
  });

  // Cuartos (97-100): 9-11 jul
  const fechas4 = [[9, 20], [10, 20], [11, 16], [11, 20]];
  fechas4.forEach(([d, h], i) => {
    pushKO("CUARTOS", d, h, 7, `Ganador P${89 + i * 2}`, `Ganador P${90 + i * 2}`);
  });

  // Semifinales (101-102): 14-15 jul
  pushKO("SEMIFINAL", 14, 20, 7, "Ganador P97", "Ganador P98", "AT&T Stadium");
  pushKO("SEMIFINAL", 15, 20, 7, "Ganador P99", "Ganador P100", "Mercedes-Benz Stadium");

  // Tercer puesto (103) y Final (104)
  pushKO("TERCER_PUESTO", 18, 19, 7, "Perdedor P101", "Perdedor P102", "Hard Rock Stadium");
  pushKO("FINAL", 19, 19, 7, "Ganador P101", "Ganador P102", "MetLife Stadium");

  await prisma.match.createMany({ data: partidos });
  console.log(`✔ ${partidos.length} partidos creados (72 de grupos + 32 de eliminatorias)`);
  console.log("Listo. Recuerda: fechas, horas y sedes son aproximadas; ajustalas en /admin.");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
