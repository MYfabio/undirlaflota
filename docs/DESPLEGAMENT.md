# DESPLEGAMENT · Undirlaflota

## Resum

| Element | Valor |
|---|---|
| Repo GitHub | `MYfabio/undirlaflota`, branca `main` |
| Hosting | Railway (auto-deploy des de GitHub) |
| Domini | `enfonsarlaflota.aulaia.cat` (CNAME a cdmon) · `undirlaflota.cat` pendent de registrar |
| BD | PostgreSQL a Railway (servei `Postgres`, variable `DATABASE_URL=${{Postgres.DATABASE_URL}}`) |
| Node | 20+ (Railway usa Nixpacks/Railpack; `npm run build` + `npm start`) |

## Variables d'entorn a Railway (servei `web`)

```
DATABASE_URL=${{Postgres.DATABASE_URL}}      # referència al servei Postgres del mateix projecte
SESSION_SECRET=<cadena llarga aleatòria>
DEMO_CLASS_CODES=DEMO-2026                   # codis acceptats també sense BD
NEXT_PUBLIC_SITE_URL=https://enfonsarlaflota.aulaia.cat
NODE_ENV=production
GOOGLE_CLIENT_ID=                            # opcional: entrada amb Google
GOOGLE_CLIENT_SECRET=
GOOGLE_HOSTED_DOMAIN=escolaindustrial.org    # només comptes d'aquest domini
SUPERADMIN_EMAILS=                           # correus (separats per comes) que validen docents i veuen totes les classes
TEACHER_EMAILS=                              # opcional: docents validats directament, sense sol·licitud
NEXT_PUBLIC_AVAILABLE_MODELS=                # ex: carrier.glb,frigate.glb,submarine.glb,fighter.glb,bomber.glb
```

Sense `DATABASE_URL` l'app funciona igualment: sessió per cookie, partides a `localStorage`, codis de `DEMO_CLASS_CODES`.

## Passos

### 1. Base de dades (Postgres a Railway)
1. Al projecte Railway: `railway add --database postgres` (ja fet: servei `Postgres`).
2. Al servei `web`: `DATABASE_URL=${{Postgres.DATABASE_URL}}` (ja fet).
3. Les taules es creen soles al primer accés (`lib/db.ts` → `ensureSchema`). No s'hi insereix cap classe: les crea el docent des de `/docent`.
4. Per afegir codis de classe: `railway connect Postgres` i
   `insert into classroom_codes (code, school, course, teacher, expires_at) values ('ESO4B-2026','Institut Escola Industrial','4t ESO B','Fabio', now() + interval '1 year');`

### 2. GitHub
```bash
gh repo create MYfabio/undirlaflota --public --source=. --remote=origin --push
```

### 3. Railway
1. New Project → Deploy from GitHub repo → `MYfabio/undirlaflota`.
2. Variables → afegeix les de dalt.
3. Settings → Networking → Custom domain `undirlaflota.cat` i `www.undirlaflota.cat`.
4. Cada push a `main` desplega automàticament. `railway.json` fixa build/start.

Amb la CLI:
```bash
railway login
railway init --name undirlaflota
railway link
railway variables --set SESSION_SECRET=... --set NEXT_PUBLIC_SITE_URL=https://enfonsarlaflota.aulaia.cat
railway up
railway domain
```

### 4. DNS (registrador del domini .cat) · valors reals generats per Railway (13/09/2026)
| Tipus | Nom | Valor |
|---|---|---|
| CNAME (o ALIAS/ANAME a l'arrel) | `@` | `8la0badi.up.railway.app` |
| TXT | `_railway-verify` | `railway-verify=c3bd07e2cf074035615b893e7c0adce41b8b2311e63c7ee0aec71469a3c8f202` |
| CNAME | `www` | `jtmi53vq.up.railway.app` |
| TXT | `_railway-verify.www` | `railway-verify=c1607c008b383a414382dc287a08e3acb5a2eb6db48fd91f311926ab1b10d9cd` |

Si el registrador no permet CNAME a l'arrel, fes servir ALIAS/ANAME o una redirecció 301 de `undirlaflota.cat` a `www.undirlaflota.cat`.
Railway emet el certificat TLS automàticament quan el DNS propaga. Comprova amb `railway domain status <id>`.

Subdomini d'aulaia (afegit 14/09/2026): CNAME `enfonsarlaflota` → `prvplho9.up.railway.app` i TXT `_railway-verify.enfonsarlaflota` = `railway-verify=07fdad9ce92c44771393dc5e0692c784895d5bfd29ed33bfcfccc708ab7264c0` a la zona `aulaia.cat` de cdmon.

URL provisional del servei: https://web-production-c5be8.up.railway.app

### 4b. Entrada amb Google (opcional)
Google Cloud Console → APIs i serveis → Credencials → ID de client OAuth (aplicació web).
Orígens: `https://enfonsarlaflota.aulaia.cat`, `http://localhost:3215`. URI de redirecció: `https://enfonsarlaflota.aulaia.cat/api/auth/google/callback` i `http://localhost:3215/api/auth/google/callback`.
L'usuari de Google queda registrat a la classe automàtica del domini (es crea sola; el seu codi és intern i no serveix per entrar) i pot reptar companys del mateix domini.

### 4c. Rols i panell de docent (`/docent`)
- **Alumne**: entra amb codi de classe i nom, o amb Google. No veu cap panell.
- **Docent**: entra amb Google, obre `/docent` i demana accés. Queda pendent fins que un superadmin el valida (o el seu correu és a `TEACHER_EMAILS`). Després pot crear classes (codi generat, vàlid un any), veure l'alumnat i les estadístiques, exportar CSV, treure un alumne i tancar o reobrir la classe.
- **Superadmin**: correu a `SUPERADMIN_EMAILS`. A més del panell de docent, valida, rebutja o retira docents i veu totes les classes.
- El rol es calcula al servidor a cada petició (`lib/roles.ts`) a partir del correu de la sessió de Google. Les rutes són a `/api/teacher/*`.
- Pendent (fase 2): alta de centres, panell de superadmin complet i panell d'alumne.

### 5. Models 3D (opcional)
Descarrega els `.glb` a `public/models/` (veure `public/models/README.md`) i defineix `NEXT_PUBLIC_AVAILABLE_MODELS`. Sense models, el joc usa geometria procedimental.

### 6. aulaia.cat
Entrada afegida a `aulaia-cat/data/apps.json` amb slug `undirlaflota`. Commit fet al repo local d'aulaia; cal desplegar-lo perquè aparegui a `/apps/undirlaflota`.

## Comprovacions abans de desplegar

```bash
npx tsc --noEmit
npm run build
```

## Estat

- [x] Landing, login, tutorial, about
- [x] Game board amb 2 visors 3D, col·locació, atac, IA, hot-seat, resultat
- [x] API + Postgres a Railway (taules auto-creades) + mode online per polling
- [x] Interfície en català, castellà i anglès
- [x] Unitats aèries (caces, bombarder) a z = 1, 2
- [x] Models .glb reals (Sketchfab CC-BY) + explosions (procedimentals i malla per als enfonsaments)
- [x] Lobby en línia: reptar companys de classe i acceptar reptes (/api/game/challenge)
- [x] Rols (alumne, docent, superadmin) i panell de docent a /docent
- [x] Fitxa a aulaia.cat (apps.json)
- [x] Servei Railway `web` creat des de GitHub, dominis afegits (pendent DNS al registrador)
- [ ] `GOOGLE_CLIENT_SECRET` a Railway (sense això no hi ha entrada amb Google ni panell de docent)
- [ ] Fase 2: alta de centres, panell de superadmin complet, panell d'alumne
- [ ] DNS undirlaflota.cat al registrador

## Docents d'altres centres

- Entren amb un enllaç per correu (`/login` → «Ets docent d'un altre centre?»), només si ja són docents validats (taula `users` o variables). L'enllaç és d'un sol ús i caduca en 20 minuts; s'envia pel servei central d'aulaia.cat (`CORREU_API_KEY`, app `enfonsar-la-flota`).
- Cada docent només veu les classes que ha creat ell (`classroom_codes.owner_email`). Qui entra per enllaç no és jugador de cap classe.
- `POST /api/alta-compte`: quan el propietari valida una sol·licitud a aulaia.cat, n8n envia una ordre signada (`X-Aulaia-Signature`, `AULAIA_WEBHOOK_SECRET`) i l'app fa l'alta prèvia del docent i li envia el correu «Ja tens compte» amb un primer enllaç (7 dies). Contracte: `docs/alta-compte-automatica.md` al repo d'aulaia.cat.
