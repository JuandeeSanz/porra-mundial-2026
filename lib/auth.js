import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";
import { prisma } from "./db";

const COOKIE = "porra_session";

function secret() {
  return new TextEncoder().encode(process.env.AUTH_SECRET || "dev-secret-cambia-esto");
}

export async function createSession(user) {
  const token = await new SignJWT({ uid: user.id, name: user.name, admin: user.isAdmin })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("30d")
    .sign(secret());
  cookies().set(COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 30,
  });
}

export function clearSession() {
  cookies().set(COOKIE, "", { path: "/", maxAge: 0 });
}

/** Sesion ligera (solo el contenido del JWT). */
export async function getSession() {
  const c = cookies().get(COOKIE);
  if (!c?.value) return null;
  try {
    const { payload } = await jwtVerify(c.value, secret());
    return payload; // { uid, name, admin }
  } catch {
    return null;
  }
}

/** Usuario fresco desde la base de datos (para comprobar permisos reales). */
export async function getSessionUser() {
  const session = await getSession();
  if (!session?.uid) return null;
  const user = await prisma.user.findUnique({
    where: { id: Number(session.uid) },
    select: { id: true, name: true, email: true, isAdmin: true },
  });
  return user;
}
