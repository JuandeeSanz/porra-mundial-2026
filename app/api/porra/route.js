import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getSessionUser } from "@/lib/auth";
import { RONDAS } from "@/lib/scoring";

const MAX_RONDA = Object.fromEntries(RONDAS.map((r) => [r.key, r.max]));

function golesValidos(n) {
  return Number.isInteger(n) && n >= 0 && n <= 99;
}

export async function POST(req) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: "Necesitas iniciar sesión" }, { status: 401 });
  }

  let body;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Petición inválida" }, { status: 400 });
  }

  const { section, payload } = body || {};
  const ahora = new Date();
  const config = await prisma.config.findUnique({ where: { id: 1 } });
  const cerrado = config && ahora >= config.lockDate;

  try {
    // ---- Predicciones de partidos (se cierran partido a partido al pitido inicial) ----
    if (section === "matches") {
      const items = Array.isArray(payload) ? payload.slice(0, 200) : [];
      const ids = items.map((i) => Number(i.matchId)).filter(Boolean);
      const matches = await prisma.match.findMany({ where: { id: { in: ids } } });
      const porId = new Map(matches.map((m) => [m.id, m]));

      let guardados = 0;
      let bloqueados = 0;
      for (const item of items) {
        const matchId = Number(item.matchId);
        const homeGoals = Number(item.homeGoals);
        const awayGoals = Number(item.awayGoals);
        const match = porId.get(matchId);
        if (!match || !golesValidos(homeGoals) || !golesValidos(awayGoals)) continue;
        if (match.date <= ahora) {
          bloqueados++;
          continue;
        }
        await prisma.matchPrediction.upsert({
          where: { userId_matchId: { userId: user.id, matchId } },
          update: { homeGoals, awayGoals },
          create: { userId: user.id, matchId, homeGoals, awayGoals },
        });
        guardados++;
      }
      return NextResponse.json({ ok: true, guardados, bloqueados });
    }

    // El resto de secciones se cierran en la fecha límite global
    if (cerrado) {
      return NextResponse.json(
        { error: "La porra está cerrada: ya no se pueden cambiar cuadro, premios ni Mejor 11" },
        { status: 403 }
      );
    }

    // ---- Cuadro: equipos elegidos por ronda ----
    if (section === "bracket") {
      const round = String(payload?.round || "");
      if (!(round in MAX_RONDA)) {
        return NextResponse.json({ error: "Ronda desconocida" }, { status: 400 });
      }
      const teamIds = [...new Set((payload?.teamIds || []).map(Number).filter(Boolean))];
      if (teamIds.length > MAX_RONDA[round]) {
        return NextResponse.json(
          { error: `Máximo ${MAX_RONDA[round]} equipos en ${round.toLowerCase()}` },
          { status: 400 }
        );
      }
      const validos = await prisma.team.findMany({ where: { id: { in: teamIds } }, select: { id: true } });
      const setValidos = new Set(validos.map((t) => t.id));
      const finales = teamIds.filter((id) => setValidos.has(id));
      await prisma.$transaction([
        prisma.bracketPick.deleteMany({ where: { userId: user.id, round } }),
        prisma.bracketPick.createMany({
          data: finales.map((teamId) => ({ userId: user.id, round, teamId })),
        }),
      ]);
      return NextResponse.json({ ok: true, guardados: finales.length });
    }

    // ---- Premios ----
    if (section === "awards") {
      const items = Array.isArray(payload) ? payload.slice(0, 50) : [];
      let guardados = 0;
      for (const item of items) {
        const categoryId = Number(item.categoryId);
        const answer = String(item.answer || "").trim().slice(0, 120);
        if (!categoryId) continue;
        if (answer) {
          await prisma.awardPick.upsert({
            where: { userId_categoryId: { userId: user.id, categoryId } },
            update: { answer },
            create: { userId: user.id, categoryId, answer },
          });
        } else {
          await prisma.awardPick.deleteMany({ where: { userId: user.id, categoryId } });
        }
        guardados++;
      }
      return NextResponse.json({ ok: true, guardados });
    }

    // ---- Mejor 11 ----
    if (section === "best11") {
      const items = (Array.isArray(payload) ? payload : [])
        .map((i) => ({
          slot: Number(i.slot),
          position: String(i.position || "").slice(0, 10),
          playerName: String(i.playerName || "").trim().slice(0, 80),
        }))
        .filter((i) => i.slot >= 1 && i.slot <= 11 && i.playerName);
      await prisma.$transaction([
        prisma.best11Pick.deleteMany({ where: { userId: user.id } }),
        prisma.best11Pick.createMany({
          data: items.map((i) => ({ userId: user.id, ...i })),
        }),
      ]);
      return NextResponse.json({ ok: true, guardados: items.length });
    }

    return NextResponse.json({ error: "Sección desconocida" }, { status: 400 });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: "Error al guardar" }, { status: 500 });
  }
}
