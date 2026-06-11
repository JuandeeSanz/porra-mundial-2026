import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/db";
import { createSession } from "@/lib/auth";

export async function POST(req) {
  let body;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Petición inválida" }, { status: 400 });
  }

  const name = String(body.name || "").trim();
  const email = String(body.email || "").trim().toLowerCase();
  const password = String(body.password || "");
  const invite = String(body.invite || "").trim();

  if (name.length < 2 || name.length > 40) {
    return NextResponse.json({ error: "El nombre debe tener entre 2 y 40 caracteres" }, { status: 400 });
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return NextResponse.json({ error: "Email no válido" }, { status: 400 });
  }
  if (password.length < 6) {
    return NextResponse.json({ error: "La contraseña debe tener al menos 6 caracteres" }, { status: 400 });
  }
  const inviteCode = process.env.INVITE_CODE;
  if (inviteCode && invite !== inviteCode) {
    return NextResponse.json({ error: "Código de invitación incorrecto" }, { status: 403 });
  }

  const existe = await prisma.user.findUnique({ where: { email } });
  if (existe) {
    return NextResponse.json({ error: "Ya existe una cuenta con ese email" }, { status: 409 });
  }

  const numUsuarios = await prisma.user.count();
  const adminEmails = (process.env.ADMIN_EMAILS || "")
    .split(",")
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
  const isAdmin = numUsuarios === 0 || adminEmails.includes(email);

  const user = await prisma.user.create({
    data: { name, email, passwordHash: bcrypt.hashSync(password, 10), isAdmin },
  });

  await createSession(user);
  return NextResponse.json({ ok: true, isAdmin });
}
