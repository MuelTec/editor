# 📗 Caderno de Estudos — App de Agendamento para Salão de Beleza

> **Objetivo:** aplicativo web (PWA) de agendamento de horários para salão de beleza,
> instalável na tela inicial pelo link, com **painel administrativo** completo e
> **login com Google**.
>
> **Referência estudada:** https://texasbarbeariia.gestaoblz.com.br/ (white-label gestaoblz)
>
> **Decisões tomadas (17/12/2026):**
> - 🔥 **Backend: Firebase** (Auth Google + Firestore via SDK — **sem Cloud Functions**, ver §13)
> - 🏪 **Escopo: 1 salão só = Texas Barbearia** (o próprio cliente)
> - 👨‍💼 **APENAS 1 profissional** (agenda muito mais simples — vira "dono do salão")
> - 💰 **Pagamentos v1: Pix + cartão na hora** — Pix com **valor já calculado** (corte ou plano), QR gerado no app
> - 🎫 **Agendamento: com conta (Google) OU sem conta** (convidado: nome + WhatsApp) — os dois caminhos
> - 🎨 **Identidade visual: preto e branco**, tirada da própria logo da Texas
> - 📅 **Funcionamento: Ter–Sáb 09:00–20:00**, almoço **12:00–14:00**, fechado domingo e segunda
> - ❌ **Cancelamento: o próprio profissional define a janela** — o painel ofere as opções + uma opção de **estorno**
> - 🌐 **Domínio próprio: `texasbarbearia.com`** (GitHub Pages aceita domínio próprio)
> - 📱 **Distribuição: PWA** — o link instala na tela inicial (Android automático, iOS via Safari → Compartilhar → Adicionar à Tela de Início)
>
> **Regra do jogo:** este é o documento de ESTUDO — nada é implementado ainda.
> Conforme decidirmos, marcamos aqui.

---

## 0. PERFIL DO CLIENTE — TEXAS BARBEARIA

> Fonte: https://www.instagram.com/texasbarbeariia (perfil verificado em 17/12/2026)

| Item | Dado |
|---|---|
| Nome | **TEXAS BARBEARIA** |
| Bio | "Excelência em estilo masculino" |
| Localização | **Bacuri • Imperatriz–MA** (bairro Bacuri) |
| Horário na bio | Ter–Sáb \| 9h às 20h ✅ (bate com o combinado) |
| Seguidores | 2.773 |
| Instagram | @texasbarbeariia (+ Threads @texasbarbeariia) |
| Highlights | "Nosso ambiente", "Atendimento", "Horários" |
| Link na bio | mapa (iconmaps.app) + outros links → **trocar pelo nosso app** |
| Desde | **EST. 2019** (consta na logo) |

### 0.1 Identidade visual — tirada da logo ✅

A logo do Instagram é **redonda, fundo preto/preto fosco, com barbeiro barbudo
centralizado e duas navalhas cruzadas atrás**, texto **TEXAS** grande em branco/prata,
**BARBEARIA** menor abaixo, e "EST. 2019" na borda. Paleta: **preto + branco/prata**.

**Paleta do tema (tokens CSS):**

```css
--bg:          #0a0a0a   /* preto quase puro — fundo */
--surface:     #141414   /* preto claro — cards */
--border:      #2a2a2a   /* cinza escuro — bordas */
--ink:         #f5f5f5   /* branco — texto principal */
--ink-muted:   #a3a3a3   /* cinza — texto secundário */
--accent:      #ffffff   /* branco puro — botões/destaques */
--accent-ink:  #0a0a0a   /* texto sobre o botão branco */
--danger:      #ef4444   /* vermelho só pra erro/cancelar */
--success:     #22c55e   /* verde só pra confirmado/pago */
```

- **Modo escuro por padrão** (é a cara da marca), com opção claro depois se quiser.
- **Botões**: fundo branco + texto preto (alto contraste = destaque total).
- **Tipografia**: fonte condensada/impactante pro título (ex.: *Oswald* ou
  *Bebas Neue* — estilo placa de barbearia) + sans legível pro resto (*Inter*).
  ⚠️ Google Fonts exige aviso de privacidade se usar; alternativa = fontes do
  sistema.
- Ícone do PWA: recortar a logo redonda em fundo preto (192/512/maskable).
- Logo redonda funciona perfeita como `<apple-touch-icon>` e avatar do app.

### 0.2 Horário de funcionamento (regra da agenda)

| Dia | Atendimento |
|---|---|
| Segunda | ❌ fechado |
| **Terça a Sábado** | **09:00 – 12:00** e **14:00 – 20:00** (almoço 12–14) |
| Domingo | ❌ fechado |

- O **intervalo de almoço 12:00–14:00 vira bloqueio fixo** no motor de slots
  (não aparece opção de horário nessa faixa).
- Último horário permitido: serviço tem que **terminar até 20:00** (regra: `inicio + duração ≤ 20:00`).
- Tudo configurável no `/admin/config` (feriados, folgas pontuais).

---

## 1. O QUE O SITE DE REFERÊNCIA ENSINA (gestaoblz)

### 1.1 O que ele já faz bem (copiar a ideia)

| Elemento | O que é | Por que importa |
|---|---|---|
| **PWA com manifest** | `manifest.json` com `display: standalone`, ícones 192/512, `start_url` | É exatamente isso que faz o link instalar na tela inicial |
| **Branding por tenant** | Logo, cor do tema (`theme-color`), nome e descrição injetados no HTML | Mesmo código, cara de app próprio |
| **Splash próprio** | Tela de carregamento com logo/banner antes do app abrir | Parece app nativo |
| **Login Google (Firebase Auth)** | `firebase` no backend | Zero senha pra lembrar = menos abandono no cadastro |
| **Rastreamento UTM** | Captura `utm_source/medium/campaign` e propaga nos links | Saber de onde veio cada cliente (Instagram? Google? panfleto?) |
| **Service worker** | Registra `firebase-messaging-sw.js` | Push notifications + funciona offline |
| **Splash com contador** | "01s, 02s…" enquanto carrega | Detalhe de UX que passa profissionalismo |

### 1.2 O que ele NÃO mostra (e é o nosso diferencial)

O site de referência é só a **vitrine de agendamento** — o painel administrativo
não é público. As funções que você pediu (alterar valores, planos, formas de
pagamento) são **exatamente onde vamos ir além**.

### 1.3 O que a pesquisa diz que "quebra" na maioria dos apps de agendamento

> ⚠️ **Lições de mercado (2026) — anotar na parede:**

1. **Horário livre que não está livre** = cliente perdido pra sempre.
   O cálculo de disponibilidade precisa combinar: turnos do profissional +
   agendamentos existentes + folgas + duração do serviço + tempo de buffer.
2. **Agendar/remarcar/cancelar são UM sistema só**, não três.
   Remarcar = cancelar + agendar **atômico** (se o novo horário falhar, o antigo volta).
3. **Dois clientes clicando no mesmo horário no mesmo segundo** — o servidor
   precisa rechecar na hora de salvar, não só no carregamento da tela.
4. **Exceções são a rotina**: encaixe no balcão, cortesia, cliente fiel.
   Se o admin não puder "passar por cima", a equipe para de usar o sistema.
   → Toda exceção fica **registrada** (log), pra não poluir os relatórios.
5. **Faltas (no-show) são o maior prejuízo** — lembretes + sinal Pix reduzem muito.

---

## 2. ARQUITETURA GERAL

```
┌─────────────────────────────────────────────────────────┐
│  PWA (React + Vite + TypeScript) — GitHub Pages         │
│                                                         │
│  📱 Área do Cliente          💻 Área do Admin            │
│  /  (vitrine)                /admin/login               │
│  /agendar (fluxo 4 passos)   /admin/agenda               │
│  /meus-horarios              /admin/servicos  ← valores │
│  /planos                     /admin/planos    ← CRUD    │
│  /login (Google)             /admin/pagamentos ← formas │
│                              /admin/clientes             │
│                              /admin/relatorios           │
│                              /admin/config               │
└──────────────────────┬──────────────────────────────────┘
                       │  SDK Firebase (100% client-side)
       ┌───────────────┴─────────────┐
       ▼                             ▼
  Firebase Auth                  Firestore
  (Google Sign-In)               (dados em tempo real)
       │
       ▼
  GitHub Pages (HTTPS — obrigatório pro PWA)
```

> ⚠️ **GitHub Pages = site 100% estático.** Não há servidor próprio nem
> Cloud Functions rodando lá. Por isso:
> - Toda lógica (slots, transações, geração de QR Pix) roda **no cliente**
>   + regras de segurança do Firestore garantem a integridade.
> - Reserva de horário anti-conflito usa **transação do Firestore** (`runTransaction`),
>   que roda no SDK — sem precisar de backend.
> - Pix: **chave estática + valor calculado** pelo app (BR Code com campo `54`)
>   → QR com valor certo sem gateway. Confirmação é manual no painel.
> - Push/e-mail: FCM funciona direto do SDK; e-mail exige serviço externo
>   (Resend/SendGrid com CORS) ou sair do escopo v1.
```

**Stack escolhida:** Vite + React + TypeScript (mesma stack do Editor) + Firebase JS SDK + GitHub Pages.

### 2.1 Domínio próprio ✅ — `texasbarbearia.com`

GitHub Pages **aceita domínio próprio** (o `.github.io` continua como fallback):

1. Comprar **`texasbarbearia.com`** (Registro.br ~R$ 40/ano; `.com` sem exigir `.br`)
2. No repo: criar arquivo `CNAME` com `texasbarbearia.com`
3. DNS: apontar pra `MuelTec.github.io` (ou nameservers GitHub)
4. GitHub ativa **HTTPS automático** (certificado Let's Encrypt) — obrigatório
   pro PWA e pro login Google
5. Alternativa: apontar o domínio pra **Firebase Hosting** (mesmo plano gratuito)
   se algum dia precisar de rewrite/headers

> **Google Login**: cada domínio (incluindo `localhost`) precisa estar
> autorizado em **Firebase Console → Authentication → Settings → Authorized domains**.

---

## 3. ESTRUTURA DE TELAS

### 3.1 Área do Cliente

| Rota | Tela | Conteúdo |
|---|---|---|
| `/` | **Vitrine** | Logo, banner, horário de funcionamento, endereço, mapa, botão "Agendar", botão "Instalar app", destaques do dia |
| `/agendar` | **Fluxo de agendamento** (4 passos) | 1) Serviço(s) → 2) Data/horário → 3) Dados (Google **ou** convidado: nome + WhatsApp) → 4) Confirmação |
| `/meus-horarios` | **Área do cliente** | Próximos agendamentos, histórico, remarcar/cancelar (2 toques). Com **conta Google**: histórico completo. Sem conta: acessa pelo **link/token** enviado na confirmação |
| `/planos` | **Planos/assinaturas** | Pacotes mensais (ex.: "corte ilimitado R$ 89/mês") com botão de contratar |
| `/login` | **Login Google** | Um botão só. Sem senha, sem formulário longo |
| `/sobre`, `/servicos` | Estáticos | Apresentação do salão |

### 3.2 Área do Admin (`/admin/*` — protegida por login + papel `admin`)

| Rota | Tela | O que faz |
|---|---|---|
| `/admin/login` | Login | Google (o dono usa a conta Google dele) |
| `/admin` | **Painel / Dashboard** | Saudação, agendamentos+faturamento do dia, receita por período, novos×recorrentes, planos (novos/renovados/vencendo), aniversariantes, top 5, ausentes 30+ |
| `/admin/agenda` | **Agenda interativa** | Abas **Hoje** (lista por hora) e **Mês** (calendário com data + horários de cada dia); 7 status do agendamento + 3 status automáticos do cliente; encaixe manual e edição |
| `/admin/clientes` | **Clientes** | Base real do CSV (157): resumo, busca sem acento, filtros (novos/ativos/ausentes/agendados), WhatsApp + e-mail por cliente |
| `/admin/caixa` | **Caixa** | No formato do relatório do GestãoBLZ: abertura/fechamento, entradas automáticas, **suplementos**, **sangrias** e **saídas**, relatório por pagamento (Pix/Crédito/Débito/Dinheiro + Pago no Agendamento, Fiado, Fiado Recebido, Pacote, Crédito Cliente), pagamentos agendados, totais e histórico |
| `/admin/servicos` | **Serviços e valores** ⭐ | CRUD de serviços: nome, duração, **preço**, profissionais que fazem, ativar/desativar |
| `/admin/planos` | **Planos** ⭐ | Adicionar/remover/editar planos: nome, preço mensal, benefícios, limite de cortes, ativo/inativo |
| `/admin/pagamentos` | **Formas de pagamento** ⭐ | Ativar/desativar: Pix (QR), cartão de crédito/débito, dinheiro, vale, crédito do cliente. Definir quais aceitas online vs. no local |
| `/admin/profissionais` | Equipe | CRUD profissionais, turnos de trabalho, folgas, foto, especialidades |
| `/admin/clientes` | CRM | Lista de clientes, histórico, notas ("alérgica a amônia"), faltas |
| `/admin/relatorios` | Relatórios | Receita por profissional/serviço/mês, taxa de ocupação, no-show, ticket médio |
| `/admin/config` | Configurações | Nome, logo, cor do tema, horário de funcionamento, política de cancelamento, **instalação do app** |

---

## 4. O MOTOR DE AGENDA (o coração — estudar bem)

### 4.1 Regras de geração de horários (slots)

> 👨‍💼 **Com 1 profissional só, tudo simplifica:** não há escolha de profissional
> no fluxo e não existe "qualquer profissional disponível" — os slots são do
> salão inteiro (o dono é quem trabalha).

```
Para cada dia:
  slots = horário de funcionamento (09:00–12:00 / 14:00–20:00)
  − agendamentos existentes (cada um ocupa SUA DURAÇÃO)
  − bloqueios/folgas marcados pelo admin (almoço 12–14 é fixo)
  − horários já passados hoje
  − tempo mínimo de antecedência (ex.: 1h)
  = horários disponíveis pro cliente
```

- **Abertura de horário pela duração do serviço** (regra do cliente):
  se o corte das 09:00 dura 40min, o próximo horário abre às **09:40** —
  sem folga extra por padrão (**buffer = 0**).
  - Buffer extra vira **1 campo configurável** no `/admin/config`
    (por se o cliente quiser 10–15min de limpeza/limpeza de ferramenta).
    ⏳ *Aguardando confirmação dele — enquanto isso, default 0.*
- **Duração vem do serviço escolhido** — definida **um por um** no cadastro
  (cada corte com seu tempo, como o cliente pediu).
- Serviços **encadeados**: cliente pode escolher 2+ serviços na mesma visita
  → durações somam.

### 4.2 Prevenção de conflito (obrigatório)

1. Ao **carregar** os horários: já filtrar os ocupados.
2. Ao **confirmar**: re-checar e rejeitar se o horário acabou de ser ocupado —
   com mensagem clara "esse horário acabou de ser ocupado, escolha outro".
   → **Transação do Firestore** (ler → verificar → gravar) roda no próprio SDK,
   funciona no GitHub Pages sem backend.

### 4.3 Agendar / Remarcar / Cancelar = sistema único

- **Remarcar** = transação: libera horário antigo + ocupa novo (se falhar, nada muda).
- **Cancelamento** = libera o horário **na hora** + regra de política
  **definida pelo próprio profissional no painel** (§5.5):
  - janela de cancelamento configurável → o admin escolhe entre **opções prontas**
  - ação do cancelamento → **opções prontas** incluindo **estorno**
  - tudo registrado em log (quem cancelou, quando, qual regra se aplicou)
- **Lista de espera**: se não tem horário, o cliente entra na fila → quando
  alguém cancela, recebe aviso "abriu um horário no dia X, quer?".

---

## 5. PAINEL ADMINISTRATIVO — detalhe dos 3 pedidos principais

### ⭐ 5.1 Alterar valores (`/admin/servicos`)

- Lista de serviços com preço editável **in-place** (clicar no preço → editar → salvar).
- Campos por serviço: `nome`, `descricao`, `duracaoMin`, `preco`, `profissionaisIds[]`, `categoria`, `ativo`, `imagem`.
- **Regra importante:** o preço que o cliente vê no app é o mesmo do banco —
  um só lugar, atualiza em tudo na hora (Firestore em tempo real).
- Histórico de alteração de preço (log: quem, quando, de quanto pra quanto)
  → evita discussão "eu não cobrava isso".
- Preço promocional opcional (de/por) com data de início e fim.

### ⭐ 5.2 Planos (`/admin/planos`)

CRUD completo:

| Campo | Exemplo |
|---|---|
| Nome | "Clube do Corte" |
| Preço mensal | R$ 89,90 |
| Cortes inclusos | 4 por mês |
| Benefícios | 10% off em produtos, prioridade na agenda |
| Duração do plano | mensal / trimestral / anual |
| Público | novo cliente / qualquer um |
| Ativo | sim/não (desativar não apaga quem já assinou) |

- **No app do cliente:** cards de planos → "Contratar" → vira um agendamento recorrente
  ou gera Pix mensal.
- Quem assina vira **cliente com plano ativo** → a agenda mostra a cota do mês
  ("2 de 4 cortes usados").
- ⚠️ Assinatura **recorrente** com Pix exige cobrança automática (Webhook Pix /
  Asaas) — **no v1: Pix manual todo mês** (admin cobra e marca como pago);
  automático fica pra v1.5.

### ⭐ 5.3 Formas de pagamento (`/admin/pagamentos`)

Toggle por forma + configuração:

| Forma | Como funciona no v1 |
|---|---|
| **Pix** | **Pix com valor calculado**: chave estática do banco + QR gerado no app com o valor dos cortes/plano já preenchido (BR Code campo `54` + txid do agendamento) → cliente paga → admin confere e marca como pago |
| **Cartão (crédito/débito)** | Marcação manual no balcão (maquininha do salão) |
| **Dinheiro** | Marcação manual |
| **Vale / crédito do cliente** | Saldo em conta (sobra de cancelamento, pix de troco) |
| **Planos** | Desconto automático: cliente com plano paga 0 no ato |

- Cada agendamento ganha status de pagamento: `pendente | pago | parcial | isento`.
- **Sinal Pix (depósito)** opcional por serviço — reduz faltas:
  admin define % ou valor fixo; regra de reembolso configurável.

### 5.4 Extras do painel que a pesquisa indica como essenciais

- **Encaixe manual** no balcão em 3 cliques (cliente sem hora marcada chega junto com o telefone tocando).
- **Exceções registradas**: cortesia, desconto manual, "passar por cima" → tudo vira log.
- **Permissões**: dono vê tudo; recepcionista agenda mas não vê financeiro;
  profissional vê só a própria agenda.
- **Status do dia**: confirmar clientes (avisa "você vai?" com 1 toque).

### ⭐ 5.5 Política de cancelamento — o profissional escolhe (regra nova)

O dono da Texas configura **em 2 caixas de seleção** no `/admin/config` —
sem depender de horário exato digitado à mão:

**① Janela de cancelamento (com quantas horas de antecedência o cliente pode cancelar):**

| Opção | Efeito |
|---|---|
| Livre (até qualquer momento) | cliente cancela quando quiser |
| Até 24 horas antes | padrão recomendado |
| Até 12 horas antes | |
| Até 6 horas antes | |
| Até 4 horas antes | |
| Até 2 horas antes | |
| Sem cancelamento pelo app | só ligando pro salão |

**② O que acontece quando cancela fora da janela (ou é falta/no-show):**

| Opção | Efeito |
|---|---|
| **Estorno** | devolver o valor pago (Pix) — registra como `estornado` no financeiro |
| Manter valor pago | o salão fica com o pagamento |
| Crédito no salão | vira saldo pro próximo atendimento |
| Aviso + sem cobrança | só registra a falta no histórico do cliente |

- A política **aparece pro cliente** antes de confirmar o agendamento
  (transparência = menos reclamação).
- Cada cancelamento grava: data, quem agiu, janela aplicada, ação tomada.
- **Estorno Pix**: no v1 é **manual** (o dono devolve pelo app do banco e marca
  "estornado" no painel) — automático só com gateway (fora do escopo).

---

## 6. LOGIN COM GOOGLE (e agendamento sem conta)

**Os dois caminhos são oficiais:**

| | **Com conta (Google)** | **Sem conta (convidado)** |
|---|---|---|
| Como entra | 1 botão, pop-up do Google | nome + WhatsApp (e e-mail opcional) |
| Agendamento | ✅ | ✅ — mesmo fluxo, sem atrito |
| Ver "meus horários" | pela conta, com histórico | por **link token** enviado na confirmação (WhatsApp/e-mail) |
| Remarcar/cancelar | 2 toques logado | 2 toques pelo link (token expira) |
| Vantagem pro salão | histórico, fidelidade, cupom automático | zero fricção pra cliente novo |

- **Firebase Auth → provider Google** para a área do cliente (logado) e para o **admin**.
- Convidado vira `clientes/{id}` no Firestore com `googleUid: null` — se depois
  ele logar com Google no mesmo e-mail, **consolidamos** os histónicos.
- Regra de segurança: cliente autenticado lê/escreve só o **próprio** agendamento;
  convidado gerencia os seus via **token** (`agendamentosTokens/{token}`).
- Admin: `usuarios/{uid}.role === 'admin'` → só o dono da Texas acessa `/admin`.

> ⚠️ **Armadilha conhecida:** login Google não funciona em `file://` nem em
> HTTP — precisa de **domínio HTTPS** (obrigatório pra PWA também).
> GitHub Pages já entrega HTTPS (`.github.io` + domínio próprio com cert).

---

## 7. PWA — INSTALAR PELO LINK (requisito do Muel)

### 7.1 O que precisa existir (checklist)

- [ ] `manifest.webmanifest`: `name`, `short_name`, `start_url`, `scope`,
      `display: standalone`, `theme_color`, `background_color`
- [ ] Ícones **192x192**, **512x512** e **maskable** (gerar igual ao `scripts/gen-icons.mjs` do Editor)
- [ ] `apple-touch-icon` 180x180 + `<meta name="apple-mobile-web-app-capable">`
      → Safari iOS: **Compartilhar → Adicionar à Tela de Início**
- [ ] Service worker (PWA mínimo: cache do shell + página offline)
- [ ] HTTPS obrigatório
- [ ] Botão **"Instalar app"** na vitrine:
  - Android/Chrome: escuta `beforeinstallprompt` → `prompt()` (é o que o gestaoblz faz com `window.__gbPwaInstall`)
  - iOS: mostra instrução "Toque em Compartilhar → Adicionar à Tela de Início"
- [ ] Detectar que já está instalado (`display-mode: standalone`) → esconder botão

### 7.2 Notificações (push)

- **Firebase Cloud Messaging** + service worker → lembrete 24h e 2h antes.
- iOS só aceita push em PWA **instalado** (iOS 16.4+) — funciona, mas o
  usuário precisa ter instalado primeiro.
- Fallback: **WhatsApp** (link `wa.me` com mensagem pronta — grátis, sem backend)
  e/ou push FCM. E-mail exige serviço externo (Resend/SendGrid) → v1.5.

---

## 8. PAGAMENTOS NO V1 (Pix com valor calculado + cartão na hora)

> ✅ **Decisão: Pix com valor conforme a seleção** — o QR é gerado com o valor
> **já preenchido** (total dos cortes escolhidos OU valor do plano). Chave Pix
> **estática** do banco (sem gateway), só o **valor** muda por agendamento.

### Como gerar QR com valor sem gateway

O Pix BR Code (padrão EMV do Bacen) é um texto `000201...` que **aceita o campo
`54` com o valor** mesmo usando chave estática. O app gera esse texto no cliente:

```
000201  → formato
01 (chave estática) / 26 (merchant account info: GUI br.gov.bcb.pix + chave)
52 0000 / 53 986 (R$) / 54 <VALOR>  ← valor calculado aqui
58 BR / 59 TEXAS BARBEARIA / 60 IMPERATRIZ / 62 <txid> / 63 <CRC16>
```

- Biblioteca leve tipo [`pix-payload`](https://www.npmjs.com/package/pix-payload)
  ou ~60 linhas próprias (CRC16-CCITT) — roda 100% no navegador.
- `txid` = código do agendamento (ex.: `TX20261217ABC`) → o admin identifica
  a qual horário pertence o pagamento.
- **O cliente abre o app do banco e paga o valor já certo** — sem digitar,
  sem erro de valor.
- ⚠️ Validar com o banco da Texas: alguns aceitam QR estático com valor, todos
  aceitam o **copia-e-cola** com valor (fallback: mostrar string + valor).
- QR aparece em 2 lugares: **na tela de confirmação** e em **"meus horários"**
  (enquanto `pendente`).

```
Fluxo Pix:
  agendamento criado (serviços somados → total; ou preço do plano)
    → app gera BR Code com valor + txid
    → cliente paga pelo banco (valor já preenchido)
    → ADMIN confere no painel e marca "pago" ✅ (ou cliente manda print)

Fluxo cartão/dinheiro:
  agendamento criado → cliente chega → admin marca "pago" no ato
```

- **Valor do plano**: cliente com plano ativo paga `0` no ato (ou a mensalidade
  fica como cobrança separada com o BR Code do valor do plano).
- Todo pagamento vira **lançamento** no relatório de receita.
- **Obrigatoriedade de sinal**: decidir se algum serviço exige pagamento
  prévio (ex.: serviços > R$ 80 ou novo cliente) — o painel pode ter toggle
  "exigir Pix antes de confirmar".

---

## 9. 🔭 MAIS COISAS PODEMOS COLOCAR (banco de ideias)

### ⭐ Fortes (recomendadas pro v1/v1.5)

- [ ] **Lista de espera inteligente** — sem horário? entra na fila e é avisada quando abre.
- [ ] **Anti no-show**: lembretes automáticos (24h/2h) + sinal Pix opcional.
- [ ] **Reagendamento por link** — 2 toques, sem login (token na URL, expira).
- [ ] **Fila/barreira de espera no dia** — "chegou, sua vez" (tipo restaurante).
- [ ] **WhatsApp integrado** — link `wa.me` com mensagem pronta ("Oi, quero remarcar meu horário de…").
- [ ] **Portfólio de trabalhos** — galeria antes/depois por profissional (Instagram do salão vira vitrine dentro do app).
- [ ] **Avaliação pós-atendimento** — pede nota 1-5 depois do horário; vira nota no perfil do profissional.
- [ ] **Carrinho de serviços** — 2-3 serviços na mesma visita (corte + barba), durações somadas.
- [ ] **Fidelidade/pontos** — 10 visitas = 1 cortesia (contador automático).
- [ ] **Vale-presente** — vende crédito, cliente presenteia (gera Pix, tem saldo).

### 💡 Médias (v1.5/v2)

- [ ] **Assinatura de planos** com cobrança recorrente (Pix automático via Asaas/Mercado Pago).
- [ ] **Carrinho de produtos** — venda de pomada/shampoo no balcão (estoque básico).
- [ ] **Comissão por profissional** — % configurável por serviço → relatório de comissão.
- [ ] **Agenda compartilhada com Google Calendar** do profissional (sync 2 vias).
- [ ] **Multi-profissional com foto e especialidade** no fluxo de agendamento.
- [ ] **Cupom de desconto** — primeiro agendamento, aniversário, indicação ("indique e ganhe").
- [ ] **Aniversário automático** — mensagem + cupom no mês do cliente.
- [ ] **Relatório de origem UTM** — de onde vem cada cliente (o gestaoblz já rastreia UTM).
- [ ] **Modo offline do admin** — ver a agenda sem sinal (cache local).
- [ ] **Etiqueta/ficha do cliente** — alergias, preferências, "nunca me agende com X".

### 🧠 Avançadas / futuras

- [ ] **IA sugerindo horários** — "melhor horário pra você: terça 15h (costuma ter menos fila)".
- [ ] **Previsão de faltas** — cliente com histórico de faltas recebe lembrete extra.
- [ ] **Multi-salão (white-label)** — evolução natural: cada salão vira um tenant com subdomínio, tema e painel próprios (é o modelo do gestaoblz).
- [ ] **App nativo (Capacitor)** — empacotar o PWA em APK/ipa se quiser lojas.
- [ ] **Recepção por voz/QR na entrada** — cliente chega, faz check-in no QR do balcão.
- [ ] **Ficha financeira completa** — contas a pagar/receber do salão.

---

## 10. MODELO DE DADOS (Firestore) — rascunho

```
salon/
  config/            → nome, logo, tema, horários, bufferMin(=0 padrao),
                       política cancelamento {janela, acao},
                       chavePix(copia-e-cola), qrPixUrl, formasPagamento{...}
  servicos/{id}      → nome, duracaoMin, preco, precoPromo, categoria, ativo
  planos/{id}        → nome, precoMensal, cotas, beneficios[], ativo
  clientes/{id}      → nome, email?, whatsapp, googleUid?, notas,
                       faltasCount, planoAtivo?, criadoEm
  agendamentos/{id}  → clienteId, servicoIds[], inicio, fim,
                       status(pendente|confirmado|atendido|faltou|cancelado),
                       pagamento{status, forma, valor, pagoEm},
                       origem(whatsapp|instagram|link|balcao), criadoEm, log[]
  agendamentosTokens/{token} → agendamentoId, expiraEm   (convidado gerencia sem conta)
  waitlist/{id}      → servicoId, dataDesejada, contato, notificadoEm
  logs/{id}          → quem, o que, quando (exceções, cortesias, mudanças de preço)
  usuarios/{uid}     → nome, email, role(admin)   ← só o dono Texas é admin
```

> 👨‍💼 **Sem coleção `profissionais`** — 1 profissional só. Os turnos/folgas
> são direto do `config` (ou uma doc `agenda/dono`).

**Regras de segurança (essenciais):**
- Cliente Google autenticado lê/escreve só o **próprio** agendamento.
- Convidado gerencia os seus via **token** (sem ler os dos outros).
- Horário é reservado por **transação** no Firestore (roda no SDK, sem backend).
- Escrita em `servicos`, `planos`, `config`, `logs` **só** com `role === 'admin'`.

---

## 11. ROADMAP SUGERIDO

```
FASE 0 — Fundação (semana 1)
  [x] Projeto Vite + React + TS + estrutura de rotas ✅ (`texasbarbearia/`)
  [ ] Firebase: projeto, Auth Google, Firestore, regras de segurança
      ⏳ sem `.env` → roda em MODO DEMO (admin aberto, dados no localStorage)
  [x] PWA: manifest + ícones + service worker + botão instalar ✅
  [x] Deploy GitHub Pages (workflow `ci/deploy-texas.yml`) + domínio próprio (CNAME `texasbarbearia.com`) ✅
      ⏳ DNS/HTTPS do domínio dependem do cliente
  [x] Login admin (Google) + guarda de rota /admin ✅ (com fallback demo)

FASE 1 — Coração do produto (semanas 2-3)
  [x] CRUD serviços/preços (admin) — valores editáveis ✅ (17/12: 20 serviços + promo por dia)
  [x] Motor de slots (1 profissional: duração pura, buffer=0, transação anti-conflito) ✅
      → `src/lib/slots.ts`: janelas 9–12/14–20, grade 30min + fim de atendimento
      (próximo corte abre quando o anterior acaba), cabe na janela, 1h antecedência
  [x] Fluxo de agendamento 4 passos — com conta Google E convidado (nome+WhatsApp) ✅
      → Serviço (botão Continuar fixo) → Horário (calendário do mês + slots,
      indisponíveis esmaecidos) → Dados (nome/WhatsApp obrig., e-mail/aniv. opc.)
      → Pagamento (Pix · Crédito · Débito · Dinheiro — vêm do catálogo do
        painel) → sucesso. Salva em `agendamentos`.
  [ ] /meus-horarios + remarcar/cancelar por link (token)

FASE 2 — Painel completo (semana 4)
  [x] Agenda dia/semana + encaixe manual + status ✅ (18/18 — pedido do cliente)
      → `/admin/agenda` · `AdminAgenda.tsx` · abas **Hoje** e **Mês**
      → **Hoje**: data por extenso, resumo (nº, confirmados, aguardando,
        finalizados + faturamento previsto) e lista em ordem de hora
        (início/fim, serviço, valor, forma, WhatsApp)
      → **Mês**: calendário D–S com **data + horários de cada dia** (chips
        coloridos por status, contagem e "+N" acima de 4), navegação ←/→,
        botão Hoje, dia atual em destaque e **detalhe do dia selecionado**
      → **7 status do agendamento** (escolhidos ao agendar/editar, com
        seletor em cada linha + botões rápidos Confirmar/Finalizar):
        Aguardando · Confirmada · Finalizada · **Editada após Finalizada** ·
        Faltou · Cancelada · Estornada → `STATUS_AGENDAMENTO` no store
      → **3 status do CLIENTE, automático** (não se escolhe — deriva das
        assinaturas): **Plano Ativo** (confirmada e vigente) · **Inadimplente**
        (tem assinatura, nenhuma vigente) · **Normal** (nunca teve) →
        `statusCliente()` casa por **telefone OU nome**; aparece na agenda,
        no formulário e no agendamento público (passo 3)
      → **Encaixe manual** e **edição** (mesmo formulário): nome, WhatsApp,
        serviço, data, horário (marcado "(ocupado)" se colidir), pagamento e
        status; editar uma **Finalizada** → vira **Editada após Finalizada**
      → migração: `atendido` → `finalizada` (idempotente, sem bump de versão)
  [x] CRUD planos ⭐ + formas de pagamento ⭐ (Pix com valor, cartão, dinheiro, vale) ✅
      → planos no formato do cliente (17/12): serviços vinculados, fichas (aceita
      meio: 5,5), dias por extenso, preço/mês, **assinantes ativos** (só no painel)
      → seed: Corte+Barba Ter–Sáb 5,5 fichas R$169,99 (3 ativos) ·
      Cabelo Ter–Sáb 3 fichas R$99,99 (3 ativos) · Cabelo Ter–Qui 4,5 fichas R$89,99
  [x] Política de cancelamento ⭐ (janela + ação com estorno — opções no painel) ✅ (/admin/config)
  [x] Dashboard completo ✅ (18/12 — pedido do cliente)
      → saudação automática (bom dia/boa tarde/boa noite + data por extenso)
      → **Hoje**: agendamentos do dia (lista + status) + faturamento do dia
        (serviços confirmados/atendidos + assinaturas Pix confirmadas no dia)
      → **Receita** com seletor: Este mês / Mês passado / Todo o período /
        Personalizado (inputs de data de–até) — soma serviços + planos no período
      → **Clientes no período** (seletor idêntico): novos × recorrentes
        (novo = primeira visita cai no período; em "todo o período": 1 visita × 2+)
      → **Planos**: novos (1ª assinatura) / renovados / vencendo (vencimento =
        contratação + 1 mês, janela de 7 dias, com contagem "3D")
      → **Aniversariantes do dia** (com idade) · **Top 5 clientes** (visitas+gasto)
        · **Ausentes 30+ dias** (esconde quem tem futuro agendado)
      → arquivos: `AdminDashboard.tsx` + classes `.dash-*` no styles.css
  [x] Dashboard v2 — visual CRM pedido pelo cliente ✅ (18/12)
      → **recharts** instalado; paleta preto/branco da Texas (decisão do cliente)
      → **KPIs no topo**: Faturamento do mês (claro) · Agendamentos do mês (escuro)
        · mini-cards "Clientes ativos" (157, +9 dez) e "Novos no mês" (9, % vs mês ant)
      → **5 gráficos**: linha novos×retornos por mês · donut recência
        (até 30d / 31–90d / 90+d) · barras agendamentos por dia da semana ·
        área atividade 14 dias · donut novos×recorrentes do período
      → relacionamento em 3 colunas (`.rel-grid`): aniversariantes · top 5 · ausentes
      → **base real**: CSV "Lista de Clientes.csv" (157 clientes ativos, abr–dez/2026)
        → `scripts/import-clientes.ps1` gera `src/lib/clientes-seed.ts` (não editar à mão)
        → tipo `Cliente` (nome, telefone, email, cadastro, ultimaAtiv, status) no store
  [x] Sidebar no desktop (≥1024px) ✅ (18/12 — decisão do cliente)
      → `AdminShell.tsx`: `<aside class="admin-side">` fixa (marca, 6 abas, e-mail, Sair);
        appbar+abas no topo escondidas no desktop; mobile continua como estava
      → container largo `.container--wide` (1180px) só no painel
  [x] Menu lateral redesenhado ✅ (18/12 — pedidos do cliente)
      → **sempre na lateral** (antes era só ≥1024px): rail de 68px só ícones;
        **expande no hover para 244px** mostrando nome de cada aba (+ sombra);
        no toque: toque na logo expande/recolhe, tocar fora fecha
      → **efeito Reveal** na barra lateral: esconde ao rolar pra baixo,
        volta ao subir (igual AppBar; respeita prefers-reduced-motion)
      → conteúdo com `margin-left: 68px`; sidebar `position: fixed` (não empurra)
  [x] Ícones modernos Lucide em vez de emoji ✅ (18/12 — "trocar todos os emojis")
      → `lucide-react` instalado; varredura: 0 emojis no código (só ① ② tipográficos)
      → tabbar (Scissors/Calendar/Ticket/Star) · sidebar (LayoutDashboard…)
        · dashboard (Sun/CloudSun/Moon, Users, Sparkles, TrendingUp, Coins…) 
        · Pix (TriangleAlert/Check/Copy) · Agendar (Zap/CreditCard/Banknote)
        · demais telas (MapPin, Camera, Tag, Pencil, X, Hourglass…)
  [x] Aba Clientes no painel ✅ (18/12 — pedido do cliente)
      → rota `/admin/clientes` + item no menu lateral (7 abas) · `AdminClientes.tsx`
      → resumo: total na base (157) · novos no mês (9) · ativos 30d (23) / ausentes 135
      → busca por nome/telefone/e-mail **ignora acento** ("abraao" acha "Abraão")
      → filtros: Todos · Novos no mês · Ativos (30d) · Ausentes 30+ (ordenado por
        dias sem vir) · Agendados (agenda futura); paginação "carregar mais" (50/vez)
      → por cliente: avatar de iniciais, nome, WhatsApp (link wa.me), e-mail
        (mailto), cadastro, última atividade + dias e badges de situação
      → **4 pedidos extras (18/12)**: seção "Clientes com plano" separada
        (assinaturas: plano, preço/mês, contratado em, vence + dias, confirmado/
        pendente pix, botão WhatsApp) · aniversariantes do dia (de quem informou
        no agendamento) · Top 5 (visitas/gasto) · **botões "Ocultar/Mostrar"**
        em planos, ausentes e lista · **botão verde de WhatsApp em toda linha**
        (wa.me/1 toque; número sem DDD válido fica sem botão)
      → resumo com 4 cartões: total (157) · novos mês (9) · ativos 30d (23) · com plano (6)
  [x] Aba Caixa no painel ✅ (18/12 — pedido do cliente)
      → rota `/admin/caixa` + item no menu lateral (8 abas) · `AdminCaixa.tsx`
      → **abertura** com saldo inicial (troco) e **fechamento** com confirmação
        ("Fechar com R$ X em caixa?") → grava `CaixaFechamento` no histórico
        e zera a sessão
      → **entradas puxadas AUTOMÁTICO** desde a abertura: agendamentos
        (confirmado|atendido) + assinaturas Pix (confirmado); saídas manuais
        (descrição + valor, removíveis)
      → **totais**: entradas · saídas · valor total de caixa (inicial + entradas − saídas)
      → **relatório por pagamento**: Pix · Crédito · Débito · Dinheiro (+ Cartão
        legado) com contagem de lançamentos
      → **pagamentos agendados (a receber)**: futuro + pendente/confirmado
      → lançamentos detalhados (colapsável) + histórico de fechamentos com
        o resumo por forma de pagamento
      → store: tipos `Caixa`/`CaixaSaida`/`CaixaFechamento` em `store.ts`
        (migração automática `{...DEFAULT, ...parsed}` — sem bump de versão)
  [x] Caixa alinhado ao relatório do **GestãoBLZ** ✅ (18/12 — PDF do cliente)
      → PDF recebido: `relatorio-caixa-2026-12-18-a-2026-12-18.pdf`
        (Saldo Inicial · Entradas · Saídas · Sangrias · Suplementos ·
        Saldo Líquido · Saldo Final + 9 formas de pagamento)
      → **Suplementos** (entrada manual de dinheiro, ex.: troco do banco) e
        **Sangrias** (retirada, ex.: depósito) — lançamentos próprios, com
        lista e total, igual às saídas
      → **saldo final = inicial + entradas − saídas + suplementos − sangrias**
        (fórmula exibida embaixo do total)
      → **5 formas novas** no catálogo (mesmos nomes do relatório):
        Pago no Agendamento · Fiado · Fiado Recebido · Pacote · Crédito Cliente
        → migração `v5` adiciona uma única vez (apagar no painel não volta)
      → **Fiado fica FORA do total de entradas** (não é dinheiro em caixa) —
        aparece com selo "a receber" + nota explicativa
      → relatório mostra sempre Pix/Crédito/Débito/Dinheiro + qualquer outra
        forma com movimento; histórico guarda `metodos: Record<string,number>`
        (registros antigos saem dos campos legados via `metodosDe()`)
      → **Fiado e Fiado Recebido são só do painel** (`SO_PAINEL` no Agendar) —
        o cliente não escolhe essas opções no app
  [x] Formas de pagamento do agendamento → catálogo do painel ✅ (18/12)
      → passo 4 do Agendar lê `formasPagamento` (ativo + ids válidos):
        Pix · Crédito · Débito · Dinheiro separados (crédito/débito eram 1 só)
      → `Agendamento.pagamento` virou union com 'credito'|'debito'|'vale';
        'cartao' mantido como legado (exibido como "Cartão (legado)")
      → validado fim a fim: agendar com crédito → confirmar → entra no
        relatório do Caixa (Crédito R$ 40)
  [x] Fotos dos serviços + mini carrossel (home e agendamento) ✅

FASE 3 — Pagamentos e avisos (semana 5)
  [x] Pix: chave estática + BR Code com valor (campo 54 + txid) + marcação manual de pago ✅
      → `src/lib/pix.ts` (EMV + CRC16 validado com o vetor oficial29B1),
      `PixCobranca.tsx` (QR + copia-e-cola), chave editável em /admin/pagamentos,
      fila "Pedidos Pix" com ✅ Recebi/Recusar (confirmar assinatura soma +1 ativo)
      → usado em: planos (Contratar → dados → Pix → pedido) e agendamento (passo4 + sucesso)
  [ ] Confirmação por WhatsApp (link wa.me com mensagem pruda)
  [ ] Push (Firebase Cloud Messaging) 24h/2h antes

FASE 4 — Retenção (semana 6)
  □ Lista de espera + avaliação pós-atendimento
  □ CRM de clientes (notas, histórico, faltas)
  □ Relatórios (receita por serviço, ticket médio, no-show)
```

---

## 12. ARMADILHAS JÁ CONHECIDAS (das pesquisas e dos seus outros projetos)

1. **HTTPS obrigatório** — PWA, push e login Google não funcionam sem.
2. **Caminho com acento** (`Projeto Padrão`) quebra builds Android/Gradle —
   se um dia virar APK, buildar em cópia em caminho ASCII (lição do Editor).
3. **iOS não dispara prompt de instalação** — preciso do botão com instruções
   manuais (Compartilhar → Adicionar à Tela de Início).
4. **Push no iOS só funciona em PWA já instalado** (iOS 16.4+) — avisar o cliente.
5. **Tela de disponibilidade e tela de escala são a mesma agenda** — nunca
   sincronizar duas cópias; ler sempre do mesmo lugar (Firestore realtime).
6. **Decidir política de reembolso/cancelamento ANTES de codar pagamento** —
   encaixar depois é a causa #1 de estouro de escopo.
7. **Relatório só é confiável se exceções e cancelamentos estornarem certo** —
   registrar tudo desde o dia 1.
8. **Horário mostrado sem re-checar na confirmação = double booking garantido.**
9. **Não pedir senha**: login Google ou OTP por WhatsApp — cada senha extra
   é um motivo de abandono.

---

## 13. DECISÕES — fechadas ✅ (17/12/2026)

- [x] **Cliente = Texas Barbearia** (@texasbarbeariia — Bacuri, Imperatriz–MA, EST. 2019)
- [x] **Identidade visual: preto e branco** tirada da logo (fundo preto, texto branco/prata)
- [x] **Pix: chave estática + valor calculado** — QR sai com o valor dos cortes ou
      do plano já preenchido, txid identifica o agendamento
- [x] **Agendamento: com conta (Google) OU sem conta** (convidado: nome + WhatsApp, gerencia por link token)
- [x] **Apenas 1 profissional** — sem tela de escolher profissional
- [x] **Horário: Ter–Sáb 09:00–12:00 e 14:00–20:00** (almoço 12–14 fixo, seg/dom fechado)
- [x] **Cancelamento: o profissional decide** — painel com opções de janela +
      opções de ação incluindo **estorno** (§5.5)
- [x] **Deploy: GitHub Pages + domínio próprio** (**`texasbarbearia.com`** + HTTPS automático)
- [x] **Abertura de horário: pela duração do serviço** — cada corte tem seu tempo
      e o próximo horário abre exatamente quando o anterior termina
      (buffer extra = 0 por padrão; se depois quiser folga entre cortes, é 1 campo)
- [x] **Mini foto por serviço** — cada corte tem uma foto de demonstração pequena,
      gerenciada **só no painel** (Serviços → editar → foto: adicionar/trocar/remover).
      A imagem é **redimensionada no app** (largura máx. 320px, JPEG ~5KB) antes de
      salvar, pra não estourar a cota do armazenamento
- [x] **Mini carrossel de cortes** — vitrine (home) **e** passo 1 do agendamento;
      mostra só os serviços que têm foto, avança sozinho a cada 3,2s (para no toque).
      No agendamento, tocar no corte já **seleciona o serviço**
- [x] **Planos recebidos (17/12)** — formato do cliente: `nome` ·
      `N serviço(s) • X,X ficha(s) • dias por extenso • R$/mês` · **`N ativos`**.
      "N ativos" = **assinantes do plano**, editável no painel (`✎ assinantes`) e
      **nunca aparece pro cliente** (§ ver Planos)

### Ainda em aberto (decidir na hora da implementação)

- [x] **Lista de preços dos cortes** — ✅ **RECEBIDA (17/12/2026)** — 20 serviços,
      já cadastrados no seed do app (`src/lib/store.ts`) e editáveis no painel:
      Corte R$40/40min · Corte+Barba+ Sobrancelha+Escova R$85/50min
      (**promo Qua R$60**) · Corte+Barba R$70/50min · Barba R$40/30min ·
      Corte+Sobrancelha R$55/40min · Hidratação R$25/10min · Sobrancelha R$15/10min ·
      Corte+Selagem R$140/110min · Limpeza Pele R$25/20min · Pigmentação Cabelo R$35/25min ·
      Pigmentação Barba R$30/25min · Selagem R$100/100min · Botox R$100/60min ·
      Corte+Hidratação R$65/50min · Penteado R$20/10min · Depilação Nariz R$15/10min ·
      Depilação Ouvido R$15/15min · Corte+Limpeza Pele R$65/50min ·
      Pezinho R$15/10min · Corte Só tesoura R$50/40min
- [x] **Promoção por dia da semana** — preço + dia (ex.: promo Qua R$60) —
      o app calcula o preço vigente e mostra "promo hoje" pro cliente
- [ ] **Buffer/folga extra entre cortes** — ⏳ **aguardando confirmação do cliente**;
      por padrão = **0** (horário abre pela duração pura)
- [ ] **Logo nova do cliente** — ⏳ aguardando o **arquivo em alta** salvo pelo cliente
      em `texasbarbearia/` (PNG/JPG). Com ele: gero favicon + ícones PWA
      (192/512/maskable/apple-touch) + boot e troco no hero/appbar.
      Hoje ainda valem os ícones antigos (T + navalhas)
- [ ] Planos: cobrança Pix **manual** todo mês (recomendado v1) ou automática?
- [ ] WhatsApp na confirmação ou só push? (`wa.me` é grátis e não exige backend)
- [ ] Exigir Pix prévio (sinal) em algum serviço? ou tudo no local?
- [ ] Horário do último agendamento: precisa **terminar até 20:00**?

---

## 14. COMO FICA A ARQUITETURA COM AS DECISÕES

```
                  TEXAS BARBEARIA — resumo final
┌──────────────────────────────────────────────────────────┐
│  PWA React+Vite+TS  →  GitHub Pages + domínio próprio    │
│  Firebase SDK puro (client-side): Auth Google + Firestore │
│                                                          │
│  VISUAL:  preto/branco (logo Texas, navalhas cruzadas)   │
│  HORÁRIO: Ter–Sáb 9h–12h / 14h–20h (almoço bloqueado)     │
│                                                          │
│  CLIENTE:  agendar com conta Google OU convidado          │
│            ver horários / remarcar / cancelar             │
│            ver política de cancelamento antes de confirmar│
│  ADMIN:    valores, planos, formas de pagamento,          │
│            política de cancelamento (janela + estorno),   │
│            agenda, encaixes, relatórios                   │
│  PAGTO:    Pix com valor calculado (BR Code + txid),      │
│            cartão/dinheiro no local                       │
│  1 PROFISSIONAL: agenda = dia livre do salão              │
└──────────────────────────────────────────────────────────┘
```

**Ganhos dessa combinação:**
- Sem Cloud Functions → **custo Firebase provavelmente no plano gratuito (Spark)**
- Sem multi-profissional → motor de slots cai pra metade da complexidade
- Pix estático + valor no QR → zero integração bancária, zero webhook,
  e o cliente paga o valor certo sem digitar
- GitHub Pages + domínio próprio → deploy automático a cada push (igual seu Editor)
- Tema preto/branco → identidade da marca sem design externo

**Riscos a vigiar:**
- **Validar o BR Code com valor no banco da Texas** antes de prometer
  (fallback: mostrar copia-e-cola + valor)
- Firestore **em transação pelo cliente** precisa de regras bem feitas
  (senão alguém agenda direto no console) → §10
- Push no iOS só funciona com PWA instalado (iOS 16.4+)
- Sem backend: lembrete automático 24h/2h depende de um **agendador** —
  v1.5 pode usar um GitHub Action diário que varre o Firestore e dispara
