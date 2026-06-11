# ⚽ La Porra · Mundial 2026

Porra del Mundial 2026 entre amigos, lista para desplegar en **Vercel**. Incluye:

- Predicción del marcador de los **104 partidos** (72 de grupos + 32 de eliminatorias).
- **Cuadro de eliminatorias**: cada participante marca qué equipos llegan a dieciseisavos, octavos, cuartos, semifinales, final, campeón y tercer puesto.
- **9 premios** (Balón de Oro, Bota de Oro, Guante de Oro…) y **Mejor 11** del torneo.
- **Clasificación** con desglose de puntos y página de **Porras** con la tarjeta de cada participante.
- Multiusuario con **registro por código de invitación** y **panel de administración** para cargar resultados, ajustar horarios/sedes, marcar clasificados por ronda, premios oficiales y Mejor 11.
- Datos reales precargados: las 48 selecciones con los grupos definitivos (tras las repescas de marzo de 2026) y las 16 sedes.

> Los horarios y sedes del calendario precargado son **orientativos**: ajústalos cuando quieras desde `/admin`, igual que en la web original.

## Tecnología

Next.js 14 (App Router, JavaScript) · Prisma · PostgreSQL · sesiones JWT en cookie httpOnly. Sin más dependencias.

---

## Puesta en marcha (unos 15 minutos)

### 1. Sube el código a GitHub

Descomprime el proyecto, crea un repositorio en GitHub y súbelo:

```bash
cd porra-mundial-2026
git init && git add -A && git commit -m "Porra Mundial 2026"
git branch -M main
git remote add origin https://github.com/TU_USUARIO/porra-mundial-2026.git
git push -u origin main
```

### 2. Crea la base de datos PostgreSQL

Lo más cómodo y gratuito: [Neon](https://neon.tech) (también vale Vercel Postgres o Supabase).

1. Crea un proyecto en Neon.
2. Copia la cadena de conexión **pooled** (la que lleva `-pooler` en el host) y asegúrate de que termina en `?sslmode=require`.

### 3. Configura el proyecto en local y siembra la base de datos

```bash
npm install
cp .env.example .env   # y rellena los valores
npx prisma db push     # crea las tablas
npx prisma db seed     # carga equipos, sedes, 104 partidos y premios
npm run dev            # http://localhost:3000
```

Variables del `.env`:

| Variable | Para qué sirve |
|---|---|
| `DATABASE_URL` | Cadena de conexión de PostgreSQL (pooled + `sslmode=require`). |
| `AUTH_SECRET` | Cadena aleatoria larga para firmar sesiones (`openssl rand -base64 32`). |
| `INVITE_CODE` | Código que tus amigos deben escribir para registrarse. |
| `ADMIN_EMAILS` | Emails (separados por comas) que serán admin al registrarse. **El primer usuario registrado es admin automáticamente.** |

### 4. Despliega en Vercel

1. En [vercel.com](https://vercel.com) → **Add New → Project** → importa tu repositorio.
2. En **Environment Variables** añade las cuatro variables del `.env`.
3. **Deploy**. No hace falta tocar nada más: `postinstall` ejecuta `prisma generate` y el build funciona solo.

Como la base de datos ya está sembrada desde tu ordenador (paso 3), la web sale andando.

### 5. Primeros pasos en la web

1. Entra en `/registro` y crea tu cuenta (la primera cuenta es admin).
2. Pasa el enlace y el `INVITE_CODE` a tus amigos.
3. En `/admin` → **Ajustes**, revisa la **fecha límite**: hasta esa fecha se puede editar cuadro, premios y Mejor 11 (las predicciones de cada partido se cierran solas cuando empieza el partido).

---

## Gestión durante el Mundial (panel `/admin`)

- **Resultados**: marcador final de cada partido (con prórroga si la hubo), casilla «Fin» y nota opcional («4-2 en penaltis»).
- **Partidos**: corrige fecha/hora y sede de cualquier partido, y asigna los equipos de los cruces de eliminatorias cuando se conozcan.
- **Rondas**: marca los equipos clasificados oficialmente en cada ronda (los 32 de dieciseisavos, los 16 de octavos…, campeón y tercero). Esto puntúa los cuadros.
- **Premios**: escribe el ganador oficial de cada premio. Admite alternativas separadas por `|` (ej. `Mbappé|Kylian Mbappé`). Puedes crear o borrar premios.
- **Mejor 11**: el once ideal oficial; se compara por nombre ignorando tildes y mayúsculas.
- **Ajustes**: título, fecha límite, y gestión de participantes (hacer admin, borrar).

## Sistema de puntos

| Acierto | Puntos |
|---|---|
| Marcador exacto | 3 |
| Resultado (1X2) | 1 |
| Equipo en dieciseisavos | 1 |
| Equipo en octavos | 2 |
| Equipo en cuartos | 3 |
| Equipo en semifinales | 5 |
| Finalista | 8 |
| Campeón | 15 |
| Tercer puesto | 5 |
| Premio acertado | 5 |
| Jugador del Mejor 11 | 2 |

Desempate: más marcadores exactos. ¿Quieres otros valores? Edita `lib/scoring.js` (constante `PUNTOS`) y vuelve a desplegar.

## Privacidad entre participantes

Las porras son públicas, pero para evitar copieteo:

- Las predicciones de un partido ajeno solo se ven cuando ese partido ya ha empezado.
- El cuadro, los premios y el Mejor 11 ajenos solo se ven a partir de la fecha límite.

## Estructura del proyecto

```
app/                Páginas (App Router) y rutas de API
components/         Navbar, MiPorra (formularios) y Admin (panel)
lib/                Prisma, auth (JWT), puntuación y ranking
prisma/             schema.prisma y seed con los datos del Mundial
middleware.js       Protege /mi-porra y /admin
```

¡Que gane el que más sepa de fútbol (o el que más suerte tenga)! 🏆
