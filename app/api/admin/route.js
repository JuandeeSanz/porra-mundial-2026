import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getSessionUser } from "@/lib/auth";
import { RONDAS } from "@/lib/scoring";

const RONDAS_VALIDAS = new Set(RONDAS.map((r) => r.key));

export async function POST(req) {
  const user = await getSessionUser();
  if (!user?.isAdmin) {
    return NextResponse.json({ error: "Solo administradores" }, { status: 403 });
  }

  let body;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Petición inválida" }, { status: 400 });
  }
  const { action, payload } = body || {};

  try {
    // ---- Resultado de un partido ----
    if (action === "resultado") {
      const matchId = Number(payload?.matchId);
      const hg = payload?.homeGoals;
      const ag = payload?.awayGoals;
      const finalizado = Boolean(payload?.finalizado);
      const note = String(payload?.note || "").slice(0, 120) || null;
      const homeGoals = hg === "" || hg == null ? null : Number(hg);
      const awayGoals = ag === "" || ag == null ? null : Number(ag);
      const valido = (n) => n === null || (Number.isInteger(n) && n >= 0 && n <= 99);
      if (!matchId || !valido(homeGoals) || !valido(awayGoals)) {
        return NextResponse.json({ error: "Datos no válidos" }, { status: 400 });
      }
      await prisma.match.update({
        where: { id: matchId },
        data: {
          homeGoals,
          awayGoals,
          note,
          status: finalizado && homeGoals !== null && awayGoals !== null ? "FINALIZADO" : "PENDIENTE",
        },
      });
      return NextResponse.json({ ok: true });
    }

    // ---- Editar datos de un partido (fecha, sede, equipos) ----
    if (action === "partido") {
      const matchId = Number(payload?.matchId);
      if (!matchId) return NextResponse.json({ error: "Partido no válido" }, { status: 400 });
      const data = {};
      if (payload.date) {
        const d = new Date(payload.date);
        if (!isNaN(d.getTime())) data.date = d;
      }
      if ("venueId" in payload) data.venueId = payload.venueId ? Number(payload.venueId) : null;
      if ("homeTeamId" in payload) data.homeTeamId = payload.homeTeamId ? Number(payload.homeTeamId) : null;
      if ("awayTeamId" in payload) data.awayTeamId = payload.awayTeamId ? Number(payload.awayTeamId) : null;
      await prisma.match.update({ where: { id: matchId }, data });
      return NextResponse.json({ ok: true });
    }

    // ---- Clasificados oficiales de una ronda ----
    if (action === "ronda") {
      const round = String(payload?.round || "");
      if (!RONDAS_VALIDAS.has(round)) {
        return NextResponse.json({ error: "Ronda desconocida" }, { status: 400 });
      }
      const teamIds = [...new Set((payload?.teamIds || []).map(Number).filter(Boolean))];
      await prisma.$transaction([
        prisma.officialRound.deleteMany({ where: { round } }),
        prisma.officialRound.createMany({
          data: teamIds.map((teamId) => ({ round, teamId })),
        }),
      ]);
      return NextResponse.json({ ok: true, guardados: teamIds.length });
    }

    // ---- Ganador oficial de un premio ----
    if (action === "premioOficial") {
      const categoryId = Number(payload?.categoryId);
      const officialAnswer = String(payload?.officialAnswer || "").trim().slice(0, 200) || null;
      if (!categoryId) return NextResponse.json({ error: "Premio no válido" }, { status: 400 });
      await prisma.awardCategory.update({ where: { id: categoryId }, data: { officialAnswer } });
      return NextResponse.json({ ok: true });
    }

    if (action === "premioNuevo") {
      const name = String(payload?.name || "").trim().slice(0, 80);
      const description = String(payload?.description || "").trim().slice(0, 200) || null;
      if (name.length < 3) return NextResponse.json({ error: "Nombre demasiado corto" }, { status: 400 });
      await prisma.awardCategory.create({ data: { name, description } });
      return NextResponse.json({ ok: true });
    }

    if (action === "premioBorrar") {
      const categoryId = Number(payload?.categoryId);
      if (!categoryId) return NextResponse.json({ error: "Premio no válido" }, { status: 400 });
      await prisma.awardCategory.delete({ where: { id: categoryId } });
      return NextResponse.json({ ok: true });
    }

    // ---- Mejor 11 oficial ----
    if (action === "mejor11") {
      const items = (Array.isArray(payload) ? payload : [])
        .map((i) => ({
          slot: Number(i.slot),
          position: String(i.position || "").slice(0, 10),
          playerName: String(i.playerName || "").trim().slice(0, 80),
        }))
        .filter((i) => i.slot >= 1 && i.slot <= 11 && i.playerName);
      await prisma.$transaction([
        prisma.best11Official.deleteMany({}),
        prisma.best11Official.createMany({ data: items }),
      ]);
      return NextResponse.json({ ok: true, guardados: items.length });
    }

    // ---- Ajustes generales ----
    if (action === "config") {
      const data = {};
      if (payload?.title) data.title = String(payload.title).trim().slice(0, 60);
      if (payload?.lockDate) {
        const d = new Date(payload.lockDate);
        if (!isNaN(d.getTime())) data.lockDate = d;
      }
      await prisma.config.upsert({
        where: { id: 1 },
        update: data,
        create: { id: 1, title: data.title || "Porra Mundial 2026", lockDate: data.lockDate || new Date() },
      });
      return NextResponse.json({ ok: true });
    }

    // ---- Usuarios ----
    if (action === "usuarioAdmin") {
      const userId = Number(payload?.userId);
      if (!userId) return NextResponse.json({ error: "Usuario no válido" }, { status: 400 });
      if (userId === user.id) {
        return NextResponse.json({ error: "No puedes quitarte el permiso a ti mismo" }, { status: 400 });
      }
      await prisma.user.update({ where: { id: userId }, data: { isAdmin: Boolean(payload?.isAdmin) } });
      return NextResponse.json({ ok: true });
    }

    if (action === "usuarioBorrar") {
      const userId = Number(payload?.userId);
      if (!userId) return NextResponse.json({ error: "Usuario no válido" }, { status: 400 });
      if (userId === user.id) {
        return NextResponse.json({ error: "No puedes borrar tu propia cuenta desde aquí" }, { status: 400 });
      }
      await prisma.user.delete({ where: { id: userId } });
      return NextResponse.json({ ok: true });
    }

    return NextResponse.json({ error: "Acción desconocida" }, { status: 400 });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: "Error al guardar" }, { status: 500 });
  }
}
