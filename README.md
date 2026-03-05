<div align="center">

# SpotiCity

**Sua música vira um arranha-céu. A cidade inteira está ouvindo.**

[![Next.js](https://img.shields.io/badge/Next.js_15-black?style=for-the-badge&logo=next.js&logoColor=white)](https://nextjs.org)
[![React Three Fiber](https://img.shields.io/badge/React_Three_Fiber-20232A?style=for-the-badge&logo=react&logoColor=61DAFB)](https://r3f.docs.pmnd.rs)
[![Supabase](https://img.shields.io/badge/Supabase-3ECF8E?style=for-the-badge&logo=supabase&logoColor=white)](https://supabase.com)
[![TypeScript](https://img.shields.io/badge/TypeScript-007ACC?style=for-the-badge&logo=typescript&logoColor=white)](https://typescriptlang.org)
[![Vercel](https://img.shields.io/badge/Vercel-000000?style=for-the-badge&logo=vercel&logoColor=white)](https://vercel.com)

*Cada usuário do Spotify tem um prédio. A altura reflete popularidade, a cor reflete o gênero, e o prédio pulsa ao vivo com o BPM da música que você está ouvindo agora.*

[**Demo ao vivo →**](https://spoticity.vercel.app) · [Reportar bug](https://github.com/caramaschiHG/SpotiCity/issues) · [Sugerir feature](https://github.com/caramaschiHG/SpotiCity/issues)

</div>

---

## O que é SpotiCity?

SpotiCity é uma experiência 3D interativa e multiplayer que converte seus dados do Spotify em um arranha-céu único numa cidade cyberpunk compartilhada. Quando você toca uma música, **todos os outros usuários veem seu prédio pulsar em tempo real**.

- 🎵 **Login com Spotify** → prédio gerado automaticamente
- 🏙️ **Cidade compartilhada** → todos os usuários convivem no mesmo mapa
- ⚡ **BPM ao vivo** → o prédio pulsa no ritmo da sua música atual
- 🗺️ **Distritos por gênero** → Pop, Rap, Electronic, Indie — cada um com visual próprio
- 📱 **PWA mobile-first** → joystick virtual, instala como app

---

## Funcionalidades

| Feature | Descrição |
|---|---|
| **Geração procedural** | Altura (popularidade), largura (playlists), cor (gênero dominante), densidade de janelas (artistas únicos) |
| **BPM Pulse** | Supabase Realtime + polling a cada 15s via API route server-side com refresh automático de token |
| **Distritos** | 4 zonas a (±400, ±400) unidades — Pop, Rap, Electronic, Indie — com anéis visuais e névoa colorida |
| **LOD system** | Full detail < 300u · material simples 300–600u · mesh simplificado > 600u |
| **Post-processing** | Bloom, Chromatic Aberration, Scanlines — via `@react-three/postprocessing` |
| **XP & Nível** | 1 hora de escuta = 10 XP · fórmula `floor(sqrt(xp/100)) + 1` · calculado via trigger no Postgres |
| **PWA** | `manifest.json`, ícones 192/512px, `display: standalone`, meta tags Apple |
| **Mobile** | nipplejs joystick, `frameloop="always"`, touch controls com `pointer-events` |

---

## Stack

```
Frontend         Next.js 15 (App Router) + React 19 + TypeScript
3D               React Three Fiber + Three.js 0.183 + @react-three/drei + postprocessing
Estado           Zustand
Estilo           Tailwind CSS v4
Backend/DB       Supabase (Auth OAuth, PostgreSQL, Realtime WebSockets)
API              Spotify Web API — top tracks/artists, audio features, currently playing
Deploy           Vercel (Edge-compatible, server actions)
```

---

## Como rodar localmente

### Pré-requisitos

- Node.js 18+
- Conta no [Supabase](https://supabase.com)
- App no [Spotify Developer Dashboard](https://developer.spotify.com/dashboard)

### 1. Clone e instale

```bash
git clone https://github.com/caramaschiHG/SpotiCity.git
cd SpotiCity
npm install
```

### 2. Configure o Spotify

No [Spotify Developer Dashboard](https://developer.spotify.com/dashboard):
1. Crie um app
2. Vá em **Settings** e adicione a Redirect URI:
   ```
   http://localhost:3000/auth/callback
   ```
3. Anote o **Client ID** e **Client Secret**

### 3. Configure o Supabase

1. Crie um projeto em [supabase.com](https://supabase.com)
2. Vá em **Authentication → Providers → Spotify** e ative, colando o Client ID e Secret
3. No **SQL Editor**, cole o conteúdo de `schema.sql` e execute
4. Em **Authentication → URL Configuration**, adicione:
   ```
   http://localhost:3000/auth/callback
   ```

### 4. Variáveis de ambiente

```bash
cp .env.example .env.local
```

Preencha `.env.local`:

```env
# Supabase
NEXT_PUBLIC_SUPABASE_URL=https://seu-projeto.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=sua-anon-key
SUPABASE_SERVICE_ROLE_KEY=sua-service-role-key

# Spotify
SPOTIFY_CLIENT_ID=seu-client-id
SPOTIFY_CLIENT_SECRET=seu-client-secret
```

### 5. Execute

```bash
npm run dev
```

Acesse `http://localhost:3000`

---

## Deploy na Vercel

```bash
# Via CLI
npm i -g vercel
vercel --prod
```

Ou importe o repositório direto em [vercel.com/new](https://vercel.com/new).

**Configure as mesmas variáveis de ambiente** nas Settings do projeto na Vercel.

Depois do deploy, atualize as URLs no Supabase e Spotify:
- **Spotify Redirect URI:** `https://seu-dominio.vercel.app/auth/callback`
- **Supabase Redirect URLs:** `https://seu-dominio.vercel.app/auth/callback`

---

## Arquitetura

```
src/
├── app/
│   ├── page.tsx                    # Landing page com login Spotify
│   ├── city/page.tsx               # Cidade 3D — carrega prédios + polling 15s
│   ├── auth/callback/route.ts      # OAuth callback: busca dados Spotify, gera prédio, salva no DB
│   └── api/spotify/now-playing/    # Server route: refresh de token + upsert now_playing
├── components/
│   ├── city/
│   │   ├── CityScene.tsx           # Canvas R3F, postprocessing, distritos, seleção de prédio
│   │   ├── Building.tsx            # Prédio 3D (LOD, BPM pulse, partículas, spotlights)
│   │   ├── CameraController.tsx    # WASD + fly-to animado
│   │   ├── AtmosphericEffects.tsx  # Chuva, poeira, feixes de luz, névoa
│   │   ├── Ground.tsx              # Grid de ruas, calçadas, tráfego
│   │   └── Skybox.tsx              # Gradiente nocturno + brilho do horizonte
│   ├── ui/
│   │   ├── BuildingInfo.tsx        # Painel lateral ao clicar num prédio
│   │   └── LevelBadge.tsx          # Badge de XP/nível
│   └── mobile/
│       └── TouchControls.tsx       # nipplejs joystick virtual
└── lib/
    ├── spotify/
    │   ├── api.ts                  # getTopTracks, getTopArtists, getPlaylistCount, etc.
    │   └── buildingMapper.ts       # Spotify data → BuildingData (altura, largura, cor, posição)
    ├── city/
    │   ├── constants.ts            # DISTRICTS, BUILDING_CONFIG, DEFAULT_THEME
    │   ├── bpmPulse.ts             # calcPulseScale, calcPulseEmissive
    │   └── textures.ts             # Atlas de janelas e emissivas
    ├── supabase/
    │   ├── client.ts               # createBrowserClient
    │   └── server.ts               # createServerClient com cookies
    ├── store.ts                    # Zustand — buildings, selectedBuilding, nowPlaying
    ├── types.ts                    # BuildingData, NowPlayingData, CityState
    └── xpSystem.ts                 # XP, nível, títulos
```

### Fluxo de dados

```
Login Spotify OAuth
       ↓
/auth/callback (server)
  → busca top tracks, artists, playlists
  → mapSpotifyToBuilding()
  → salva tokens Spotify no profiles
  → upsert profile + listening_stats
       ↓
/city (client)
  → carrega todos os prédios do Supabase
  → subscribe Realtime em now_playing
  → poll /api/spotify/now-playing a cada 15s
       ↓
/api/spotify/now-playing (server)
  → lê token do DB, refresha se expirado
  → busca currently-playing + audio-features
  → upsert now_playing → dispara Realtime
       ↓
Todos os clientes recebem o update via WebSocket
  → building.pulse(bpm, energy)
```

---

## Banco de dados

```sql
profiles          -- id, display_name, avatar_url, building_data (JSONB),
                  -- position_x, position_z, xp, level,
                  -- spotify_access_token, spotify_refresh_token, spotify_token_expires_at

listening_stats   -- user_id, total_minutes, top_genres[], top_artists (JSONB), top_tracks (JSONB)

now_playing       -- user_id, track_name, artist_name, album_art_url,
                  -- bpm, energy, is_playing, genre, updated_at
                  -- (Realtime enabled)
```

Trigger `update_xp_on_listening` atualiza `profiles.xp` e `profiles.level` automaticamente a cada mudança em `listening_stats`.

---

## Contribuindo

Pull requests são bem-vindos. Para mudanças grandes, abra uma issue primeiro para discutir o que você gostaria de mudar.

```bash
# Fork → clone → branch
git checkout -b feature/minha-feature

# Desenvolva, depois:
npm run build   # zero erros antes do PR
```

---

## Licença

MIT — veja [LICENSE](LICENSE) para detalhes.

---

<div align="center">

Feito com ☕ + Spotify + React Three Fiber

**[spoticity.vercel.app](https://spoticity.vercel.app)**

</div>
