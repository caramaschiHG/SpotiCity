# 🏙️ SpotiCity

**Sua música vira um arranha-céu que pulsa no ritmo. A cidade inteira está ouvindo.**

SpotiCity é uma experiência web interativa em 3D que transforma os seus hábitos musicais (e os dos seus amigos) em uma cidade cyber-futurista viva e persistente. Cada usuário é dono de um prédio. A altura, largura, cores e batidas do neon pulsam baseados na sua música atual, nos seus artistas preferidos e nas horas ouvidas.

---

## 🎮 Funcionalidades Principais

* **Cidade 3D (Web/Mobile):** Voe livremente pelo espaço usando React Three Fiber, seja usando teclado e mouse no Desktop ou Joysticks virtuais no celular.
* **Geração Procedural por Gênero:** Seu prédio é moldado pelo seu perfil. Fãs de Rock ficam em distritos avermelhados, música Eletrônica em verde-ciano, Pop em tons de rosa, etc.
* **Pulso Ao Vivo:** O arranha-céu reage instantaneamente em 3D à velocidade (BPM) e energia da música que você está ouvindo no Spotify, emitindo partículas e luzes correspondentes. Habilidades de fallback asseguram o funcionamento mesmo quando há flutuações na Web API.
* **Ambientação Dinâmica (Post-Processing):** Gráficos imersivos usando efeitos avançados (*Bloom*, Aberração Cromática, *Scanlines*). O céu reage de acordo com "Eventos Globais" (quando muita gente ouve a mesma coisa).
* **Multiplayer Assíncrono e Realtime:** Conecta todos os usuários através de Websockets via Supabase. Veja a música dos outros habitantes trocando em tempo real, lado a lado.
* **Progressão RPG:** Suba de nível ouvindo mais horas de música. Quanto mais você escuta, maior fica a sua estrutura.

---

## 🛠️ Stack Tecnológico

* **Frontend:** React 19, Next.js 15 (App Router), Tailwind CSS 4
* **Gráficos 3D:** Three.js, React Three Fiber (`@react-three/fiber`), Drei, PostProcessing
* **Backend & Auth:** Supabase (Auth, PostgreSQL DB, Realtime Websockets)
* **APIs:** Spotify Web API (OAuth, Playback, Top Items, Audio Features)
* **Hospedagem Recomendada:** Vercel

---

## 🚀 Como Configurar e Rodar Localmente

Siga o passo a passo abaixo para rodar o projeto do zero:

### 1. Requisitos Prévios

- **Node.js** v18+ e **npm** (ou pnpm/yarn).
- Conta no **Supabase** (para Banco de Dados e Login).
- Conta no [**Spotify for Developers**](https://developer.spotify.com/dashboard) (Crie um App para obter suas Keys).

### 2. Configuração do Spotify (Painel Developer)
1. Crie um app no *Spotify Developer Dashboard*.
2. Acesse as "Settings" do app criado e adicione uma **Redirect URI**:
   - Para desenvolvimento local: `http://localhost:3000/auth/callback`
   - (Salve ambas as Keys: *Client ID* e *Client Secret*)

### 3. Configuração do Supabase
1. Crie um novo projeto no [Supabase](https://supabase.com).
2. Na aba **Authentication**, vá em **Providers** e ative o **Spotify**:
   - Cole o seu `Client ID` e `Client Secret` do passo 2.
3. Na aba **SQL Editor**, copie e cole todo o conteúdo do arquivo `schema.sql` presente na raiz desse repositório e rode (Run) para criar as tabelas e aplicar Segurança de Linha (RLS) e Functions necessárias.
4. (Opcional, mas recomendado) Garanta que o recurso de *Realtime* está devidamente ativado na tabela `now_playing` através do dashboard.

### 4. Configuração das Variáveis de Ambiente
1. Clone este repositório e acesse a pasta.
2. Copie o arquivo base de variáveis:
   ```bash
   cp .env.example .env.local
   ```
3. Preencha as chaves no novo arquivo `.env.local` usando as infos do seu Dashboard do Supabase (Project Settings -> API) e do Spotify.

### 5. Instalação e Execução

```bash
# Instale as dependências
npm install

# Rode o app de desenvolvimento
npm run dev
```

O projeto estará disponível em: `http://localhost:3000`.

---

## 🌐 Preparando para Distribuição (Produção)

1. Faça o build para testar e validar erros de build/types:
   ```bash
   npm run build
   ```
2. Adicione seu repositório no Github e faça deploy automático importando o repo para a **Vercel** ou plataforma similar.
3. Configure **exatamente as mesmas variáveis** do seu `.env.local` também nas configurações de variáveis de ambiente da plataforma de hospedagem.
4. Lembre-se que agora a sua URL real de Redirect do Spotify OAuth mudou! Atualize o seu app lá no painel do Spotify adicionando a URL final (ex: `https://seu-dominio.vercel.app/auth/callback`).

---

**Construído durante experiências de NextGen UX com Next.js & IA.**
