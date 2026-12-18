# 💈 Texas Barbearia — Agendamento (PWA)

App de agendamento pra **Texas Barbearia** (Bacuri • Imperatriz–MA) —
instalável na tela inicial pelo link, com painel administrativo e login Google.

> 📗 Estudo completo das funções: [`../ESTUDO-SALAO-AGENDAMENTO.md`](../ESTUDO-SALAO-AGENDAMENTO.md)

## O que já tem (Fase 0)

- ✅ **PWA**: manifest, ícones gerados (P&B da logo), service worker, botão
  "Instalar app" (Android automático / iOS com instruções)
- ✅ **Tema preto/branco** da identidade da Texas
- ✅ **Vitrine**: horário (Ter–Sáb 9h–12h / 14h–20h), local, Instagram, Maps
- ✅ **Fluxo de agendamento** em 4 passos (estrutura)
- ✅ **Painel admin** (`/admin`): Dashboard, Agenda, **Serviços/valores**,
  **Planos**, **Formas de pagamento**, Config (**política de cancelamento
  com estorno**)
- ✅ **CRUD funcional** (serviços, planos, formas, config) — em modo demo
  salva no `localStorage`; com Firebase vira Firestore
- ✅ **Login Google** estruturado (liberado após configurar o `.env`)
- ✅ Deploy workflow em [`../ci/deploy-texas.yml`](../ci/deploy-texas.yml)

## Rodar

```bash
cd texasbarbearia
npm install
npm run dev        # http://localhost:5173
npm run build      # dist/
npm run gen:icons  # regenera os ícones PWA
```

## Configurar o Firebase

1. [Firebase Console](https://console.firebase.google.com) → novo projeto
2. **Authentication → Sign-in method → Google** → habilitar
3. **Firestore Database** → criar (modo produção)
4. App web → copiar as chaves pra `.env` (ver `.env.example`)
5. **Authentication → Settings → Authorized domains**: adicionar
   `texasbarbearia.com` e o `.github.io`
6. Pra dar role admin: no console, em **Authentication → user →
   Edit → custom claims → `{"role":"admin"}`**

## Deploy (GitHub Pages + domínio próprio)

1. Push no repo em `main`
2. Copiar `ci/deploy-texas.yml` → `.github/workflows/` (precisa do token com
   escopo `workflow`: `gh auth refresh -s workflow`)
3. Repo → Settings → Pages → Source: **GitHub Actions**
4. Domínio **texasbarbearia.com**: arquivo `CNAME` já está em `public/`;
   apontar o DNS (A records do GitHub ou CNAME `MuelTec.github.io`) e
   habilitar "Enforce HTTPS"

## Próximas fases

- **Fase 1**: motor de slots (duração pura, buffer=0), confirmação transacional,
  agendamento com conta/convidado, "meus horários" por link token
- **Fase 2**: agenda do dia no painel, encaixes, planos no app do cliente
- **Fase 3**: Pix com valor calculado (BR Code + txid), lembretes WhatsApp/push
- **Fase 4**: lista de espera, avaliação, CRM, relatórios

## Estrutura

```
texasbarbearia/
├── index.html            # boot + registro do SW + guarda de instalação PWA
├── public/
│   ├── manifest.webmanifest
│   ├── sw.js             # cache do shell + offline
│   ├── CNAME             # texasbarbearia.com
│   └── icons/            # gerados por scripts/gen-icons.mjs
├── scripts/gen-icons.mjs # ícones PWA em P&B (sem dependências)
└── src/
    ├── App.tsx           # rotas + guardas (admin/demo)
    ├── lib/
    │   ├── firebase.ts   # init lazy (sem .env → modo demo)
    │   ├── auth.tsx      # contexto Google + role admin
    │   └── store.ts      # CRUD (localStorage → Firestore na Fase 1)
    ├── components/       # AppBar, InstallButton
    └── pages/            # Vitrine, Agendar, MeusHorarios, Planos, Login
        └── admin/        # Dashboard, Agenda, Serviços, Planos, Pagamentos, Config
```
