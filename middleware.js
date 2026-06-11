import { NextResponse } from "next/server";
import { jwtVerify } from "jose";

export async function middleware(req) {
  const { pathname } = req.nextUrl;
  const token = req.cookies.get("porra_session")?.value;

  if (token) {
    try {
      const secret = new TextEncoder().encode(
        process.env.AUTH_SECRET || "dev-secret-cambia-esto"
      );
      const { payload } = await jwtVerify(token, secret);
      if (pathname.startsWith("/admin") && !payload.admin) {
        return NextResponse.redirect(new URL("/mi-porra", req.url));
      }
      return NextResponse.next();
    } catch {
      // token invalido o caducado: continua al login
    }
  }

  const url = new URL("/login", req.url);
  url.searchParams.set("next", pathname);
  return NextResponse.redirect(url);
}

export const config = {
  matcher: ["/mi-porra/:path*", "/admin/:path*"],
};
