# Travesía

Agencia de viajes con organizador: un globo terráqueo que giras y pellizcas con dos dedos para bajar de continente a ciudad, barrio y lugar (hoteles, restaurantes, bares, museos y sitios de interés), con precios de vuelo y hotel. Cada paso del viaje tiene su color.

- **Web:** Next.js 16 (App Router) + React 19 + TypeScript
- **Base de datos y login:** Supabase (Postgres + Auth)
- **Acceso:** Google, Apple o correo y contraseña, siempre con verificación en dos pasos (app autenticadora) y códigos de respaldo

## Qué hay

| Ruta | Qué hace |
| --- | --- |
| `/` | Globo a pantalla completa con “¿A dónde quieres ir ahora?”, luego explorador, ruta por colores y organizador por días |
| `/login` | Entrar o crear cuenta con Google, Apple o correo; recuperar contraseña |
| `/mfa` | Activar la app autenticadora (QR), códigos de respaldo y verificación en cada inicio de sesión |
| `/mis-viajes` | Tus viajes guardados con progreso por colores y filtros |
| `/viaje/[id]` | Organizador del viaje en seis pestañas con su color: Vuelos, Reservaciones, Checklist, Actividades, Costos y Compras |
| `/lugar/[id]` | Ficha de un hotel, restaurante, bar, museo o lugar |
| `/cuenta` | Perfil, seguridad, cuentas conectadas, cambiar contraseña, cerrar sesiones |

La seguridad vive en la base de datos: cada usuario solo ve sus propios viajes (Row Level Security), y las tablas personales exigen una sesión verificada en dos pasos (`aal2`). Aunque alguien tuviera tu contraseña, sin el segundo paso la base de datos no le entrega nada.

## Ponerlo en marcha

### 1. Proyecto de Supabase

1. Crea un proyecto en [supabase.com](https://supabase.com).
2. Aplica la estructura y los datos de ejemplo. Con la CLI:
   ```bash
   npx supabase link --project-ref TU_PROJECT_REF
   npx supabase db push            # aplica supabase/migrations
   psql "$DATABASE_URL" -f supabase/seed.sql
   ```
   O sin CLI: en **SQL Editor** ejecuta, en este orden, `supabase/migrations/20261207000000_init.sql`, `supabase/migrations/20261208000000_organizador.sql` y `supabase/seed.sql`.

### 2. Login

En **Authentication** de Supabase:

- **URL Configuration:** *Site URL* = tu dominio (o `http://localhost:3000`). En *Redirect URLs* añade `http://localhost:3000/auth/callback` y `https://TU-DOMINIO/auth/callback`.
- **Sign In / Providers → Email:** déjalo activo. Recomendado: confirmar correo.
- **Google:** crea un *OAuth Client ID* (tipo Web) en Google Cloud Console. Como *Authorized redirect URI* pon `https://TU_PROJECT_REF.supabase.co/auth/v1/callback`. Copia el Client ID y el secreto en Supabase.
- **Apple:** necesitas una cuenta de Apple Developer. Crea un *Services ID* con *Sign in with Apple*, con el mismo redirect `https://TU_PROJECT_REF.supabase.co/auth/v1/callback`, y una clave `.p8`. Pega los datos en Supabase.
- **Multi-Factor:** activa *TOTP (App Authenticator)*. Activa también *Recovery codes* si tu plan lo ofrece. Si no lo ofrece, la app funciona igual y solo oculta los códigos de respaldo.
- Opcional, para conectar Google o Apple desde `/cuenta` a una cuenta de correo existente: activa *Allow manual linking*.

### 3. Variables de entorno

```bash
cp .env.example .env.local
```

Rellena `NEXT_PUBLIC_SUPABASE_URL` y `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`. Las encuentras en **Project Settings → API Keys**; usa la clave *publishable* o la *anon*, **nunca** la *service_role*. `NEXT_PUBLIC_SITE_URL` es tu dominio.

### 4. Correr

```bash
npm install
npm run dev        # http://localhost:3000
npm run typecheck
npm run build && npm start
```

### 5. Publicar (Vercel)

1. Importa el repositorio en [vercel.com](https://vercel.com).
2. Añade las mismas tres variables de entorno.
3. Despliega, y añade `https://TU-DOMINIO/auth/callback` a las *Redirect URLs* de Supabase.

## Base de datos

- **Catálogo** (`continents`, `cities`, `barrios`, `places`): lectura pública, con precios de ejemplo en USD. Solo Lisboa tiene mapa de barrios por ahora.
- **Personal** (`profiles`, `trips`, `trip_items` y las tablas del organizador: `trip_flights`, `trip_reservations`, `trip_checklist`, `trip_activities`, `trip_expenses`, `trip_purchases`): solo el dueño, y solo con verificación en dos pasos. El perfil se crea solo al registrarse.

## Pendiente

- Pago y confirmación reales (Stripe o Mercado Pago) y precios en vivo de vuelos y hoteles (APIs de proveedores).
- Más ciudades con mapa de barrios.
- Verificación por SMS (requiere Twilio u otro proveedor).
