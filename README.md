# Casa Luz do Mundo

**[English](#english) · [Português](#português)**

<!-- SCREENSHOT: hero — tela de login no celular / login screen on mobile -->
<!-- ![Login screen](docs/screenshots/login.png) -->

---

## English

### Context

Casa Luz do Mundo is a **volunteer, free-of-charge project** built for a shelter
(*casa de acolhimento*) that welcomes people in vulnerable situations. The goal is
to give the staff a simple tool they can open on their own phones, with no
installation from an app store and no cost to the organization.

This repository contains the web app (a PWA) and the database rules that protect
the data. No real data is included: only structure.

### Features

- Email and password login (Supabase Auth), with error messages in Portuguese.
- After login, the app looks up the signed-in staff member and greets them by
  name and role.
- Access is blocked for staff who are inactive, dismissed, or have the
  `Sem acesso` (no access) role.
- Session is remembered on the device, and **expires after 7 days**, forcing a
  new password login.
- Installable as an app on Android, iOS and desktop (PWA), with its own icon and
  standalone window.
- Mobile-first, clean interface (IBM Plex Sans, square corners, accent `#2F5D8A`).

<!-- SCREENSHOT: tela inicial após login / home screen after login -->
<!-- ![Home screen](docs/screenshots/home.png) -->

<!-- SCREENSHOT: app instalado no celular / installed app on phone -->
<!-- ![Installed PWA](docs/screenshots/pwa.png) -->

### Stack

| Layer    | Technology |
|----------|------------|
| Frontend | [Vite](https://vite.dev) + vanilla JavaScript (no framework) |
| Backend  | [Supabase](https://supabase.com): Postgres, Auth, Row Level Security |
| PWA      | [vite-plugin-pwa](https://vite-pwa-org.netlify.app) (Workbox service worker + web manifest) |

### Security

The browser only ever holds the Supabase **publishable** key, which is designed
to be public. It gives no access by itself: every read and write is checked by
**Row Level Security (RLS)** in Postgres. The `service_role` key is never used by
the app and is not in this repository.

**RLS.** Every table has RLS enabled. Authorization lives in a `privado` schema
that is not exposed through the Supabase REST API. Its functions run as
`SECURITY DEFINER` with an empty `search_path`, so policies can call them without
recursion or search-path hijacking:

| Function | Returns |
|---|---|
| `privado.sessao_valida()` | `true` if the current session is less than 7 days old |
| `privado.meu_perfil()` | the signed-in user's role, or `NULL` if they are inactive, dismissed, `Sem acesso`, or their session expired |
| `privado.meu_funcionario_id()` | the signed-in staff member's id, or `NULL` under the same conditions |

Policies are written against these functions. For example, on `funcionario`:
each person can read only their own row, the management role (`Direção`) can
read and edit everyone, and there is no `DELETE` policy at all (dismissal is
recorded in `desligado_em`).

**7-day session expiry.** Supabase refresh tokens would keep a session alive
indefinitely. To force a new password login every 7 days, the rule is enforced
**in the database**: `privado.sessao_valida()` reads the `session_id` claim from
the JWT and checks that the matching row in `auth.sessions` was created less than
7 days ago. Once it expires, RLS returns no rows, even with a valid JWT.

The frontend mirrors the rule only to show a friendly message: it stores the
login time in `localStorage` and signs the user out when it is 7 days old, both
when the app opens and when the tab regains focus. If the database returns no
row for a restored session, the app also treats it as expired. The app check is
a convenience; the database check is what actually protects the data.

**Scope of this repository.** Role-based RLS is applied to 20 tables, including
sensitive health and incident records. Only the staff module (`funcionario`) is
published here, to protect the organization and the people it serves.

Schema, functions and policies for that module are in
[`supabase/migrations/`](supabase/migrations/).

### Running locally

Requirements: Node.js 20+ and a Supabase project.

```bash
git clone https://github.com/<your-user>/casa-luz-do-mundo.git
cd casa-luz-do-mundo
npm install
cp .env.example .env   # then fill in your Supabase URL and publishable key
```

Apply the database structure (with the [Supabase CLI](https://supabase.com/docs/guides/cli)):

```bash
supabase link --project-ref <your-project-ref>
supabase db push
```

Or paste the files from `supabase/migrations/` into the SQL Editor, in order.
Then create a user in **Authentication → Users** and a row in `funcionario` with
its `auth_user_id`.

```bash
npm run dev      # http://localhost:5173
npm run build    # production build in dist/
npm run preview  # serve the build locally
```

To test on a phone on the same Wi-Fi, use the *Network* address printed by
`npm run dev`. Installing the PWA requires HTTPS (or `localhost`).

### License

[MIT](LICENSE) © Leticia Fernanda da Silva

---

## Português

### Contexto

O Casa Luz do Mundo é um **projeto voluntário e gratuito**, feito para uma casa
de acolhimento que recebe pessoas em situação de vulnerabilidade. O objetivo é
dar à equipe uma ferramenta simples, que abre no próprio celular, sem instalar
nada por loja de aplicativos e sem custo para a instituição.

Este repositório contém o app web (uma PWA) e as regras do banco que protegem os
dados. Nenhum dado real está incluído, apenas a estrutura.

### Funcionalidades

- Login com e-mail e senha (Supabase Auth), com mensagens de erro em português.
- Depois do login, o app busca o funcionário logado e o cumprimenta pelo nome e
  perfil.
- O acesso é bloqueado para quem está inativo, desligado ou com perfil
  `Sem acesso`.
- A sessão fica salva no aparelho e **expira em 7 dias**, exigindo novo login
  com senha.
- Instalável como app no Android, iOS e computador (PWA), com ícone próprio e
  janela independente.
- Interface limpa e pensada primeiro para o celular (IBM Plex Sans, cantos
  quadrados, cor de destaque `#2F5D8A`).

<!-- SCREENSHOT: tela inicial após login -->
<!-- ![Tela inicial](docs/screenshots/home.png) -->

<!-- SCREENSHOT: app instalado no celular -->
<!-- ![PWA instalada](docs/screenshots/pwa.png) -->

### Stack

| Camada   | Tecnologia |
|----------|------------|
| Frontend | [Vite](https://vite.dev) + JavaScript puro (sem framework) |
| Backend  | [Supabase](https://supabase.com): Postgres, Auth, Row Level Security |
| PWA      | [vite-plugin-pwa](https://vite-pwa-org.netlify.app) (service worker Workbox + web manifest) |

### Segurança

O navegador só tem a chave **publishable** do Supabase, que foi feita para ser
pública. Ela não dá acesso a nada sozinha: toda leitura e escrita é verificada
pelo **Row Level Security (RLS)** do Postgres. A chave `service_role` nunca é
usada pelo app e não está neste repositório.

**RLS.** Todas as tabelas têm RLS ligado. A autorização fica num schema
`privado`, que não é exposto pela API REST do Supabase. As funções dele rodam
como `SECURITY DEFINER` com `search_path` vazio, então as policies podem
chamá-las sem recursão e sem risco de sequestro do search_path:

| Função | Retorna |
|---|---|
| `privado.sessao_valida()` | `true` se a sessão atual tem menos de 7 dias |
| `privado.meu_perfil()` | o perfil do usuário logado, ou `NULL` se ele estiver inativo, desligado, `Sem acesso` ou com a sessão vencida |
| `privado.meu_funcionario_id()` | o id do funcionário logado, ou `NULL` nas mesmas condições |

As policies usam essas funções. Por exemplo, em `funcionario`: cada pessoa lê
só a própria linha, a `Direção` lê e edita todas, e não existe policy de
`DELETE` (o desligamento é registrado em `desligado_em`).

**Expiração da sessão em 7 dias.** Os refresh tokens do Supabase manteriam a
sessão viva para sempre. Para exigir um novo login com senha a cada 7 dias, a
regra é aplicada **no banco**: `privado.sessao_valida()` lê o `session_id` do JWT
e confere se a linha correspondente em `auth.sessions` foi criada há menos de 7
dias. Depois disso, o RLS não devolve nenhuma linha, mesmo com um JWT válido.

O frontend repete a regra só para mostrar uma mensagem amigável: ele salva a
hora do login no `localStorage` e desloga quando ela passa de 7 dias, ao abrir o
app e quando a aba volta ao foco. Se o banco não devolver a linha numa sessão
restaurada, o app também considera a sessão expirada. A verificação no app é uma
conveniência; quem protege os dados de verdade é o banco.

**Escopo deste repositório.** RLS por perfil aplicado em 20 tabelas, incluindo
dados sensíveis de saúde e ocorrências. Apenas o módulo de funcionários
(`funcionario`) é publicado neste repositório, para proteger a instituição e as
pessoas que ela atende.

Schema, funções e policies desse módulo estão em
[`supabase/migrations/`](supabase/migrations/).

### Como rodar localmente

Requisitos: Node.js 20+ e um projeto no Supabase.

```bash
git clone https://github.com/<seu-usuario>/casa-luz-do-mundo.git
cd casa-luz-do-mundo
npm install
cp .env.example .env   # depois preencha a URL e a chave publishable do Supabase
```

Aplique a estrutura do banco (com a [Supabase CLI](https://supabase.com/docs/guides/cli)):

```bash
supabase link --project-ref <ref-do-seu-projeto>
supabase db push
```

Ou cole os arquivos de `supabase/migrations/` no SQL Editor, na ordem. Depois
crie um usuário em **Authentication → Users** e uma linha em `funcionario` com o
`auth_user_id` dele.

```bash
npm run dev      # http://localhost:5173
npm run build    # build de produção em dist/
npm run preview  # serve o build localmente
```

Para testar no celular no mesmo Wi-Fi, use o endereço *Network* que o
`npm run dev` mostra. Instalar a PWA exige HTTPS (ou `localhost`).

### Licença

[MIT](LICENSE) © Leticia Fernanda da Silva
