# Vercel Sample App

Aplicacao base em `Next.js`, `React`, `Tailwind CSS` e `PostgreSQL` para deploy na `Vercel`, agora com autenticacao propria por email/senha, sessao em cookie seguro, roles por rota e telas administrativas para usuarios e roles.

Ela continua servindo como template para novos projetos, mas ja inclui o fluxo completo de bootstrap do banco, migracao para schema `1.1`, usuario administrador inicial e protecao das rotas privadas.

## Visao geral

O projeto demonstra um padrao reutilizavel para apps hospedadas na Vercel:

- frontend em `Next.js` App Router
- conexao PostgreSQL lida a partir de `DATABASE_URL` ou `POSTGRES_URL`
- bootstrap de schema em `/db_bootstrap`
- autenticacao local com email e senha
- sessao via cookie `HttpOnly`
- autorizacao baseada em role com permissoes por rota
- administracao de usuarios e roles
- landing page protegida em `/`
- endpoint de saude em `/api/health`

## Stack

| Camada | Pacote / servico | Versao |
| --- | --- | --- |
| Frontend framework | `next` | `16.0.10` |
| UI runtime | `react` | `19.0.0` |
| UI runtime | `react-dom` | `19.0.0` |
| Styling | `tailwindcss` | `3.4.17` |
| CSS pipeline | `postcss` | `8.5.3` |
| CSS compatibility | `autoprefixer` | `10.4.20` |
| Language | `typescript` | `5.8.2` |
| Database driver | `pg` | `8.13.1` |
| Modal primitive | `@radix-ui/react-dialog` | `1.1.2` |
| Utility classes | `clsx` | `2.1.1` |
| Tailwind merge helper | `tailwind-merge` | `2.5.2` |
| Hosting | `Vercel` | managed platform |
| Database | `Vercel Postgres` backed by `Neon` | managed service |

## Arquitetura principal

### Arquivos mais importantes

| Arquivo | Responsabilidade |
| --- | --- |
| `app/page.tsx` | Landing page protegida e redirecionamento quando o banco ainda nao esta pronto |
| `app/db_bootstrap/page.tsx` | Bootstrap, migracao e tela de diagnostico do banco |
| `app/login/page.tsx` | Tela publica de login |
| `app/logout/route.ts` | Encerramento de sessao |
| `app/change-password/page.tsx` | Troca de senha do usuario autenticado |
| `app/admin/users/page.tsx` | Administracao de usuarios |
| `app/admin/roles/page.tsx` | Administracao de roles |
| `app/api/health/route.ts` | Endpoint protegido de readiness e diagnostico |
| `middleware.ts` | Bloqueio das rotas autenticadas antes da renderizacao |
| `lib/bootstrap.ts` | Criacao de schema, seed inicial e migracao `1.0 -> 1.1` |
| `lib/auth/config.ts` | Configuracao de cookie, TTL e debug de login |
| `lib/auth/users.ts` | Login, validacao de senha e debug da tentativa de autenticacao |
| `lib/auth/admin-users.ts` | Regras de negocio da administracao de usuarios |
| `lib/auth/admin-roles.ts` | Regras de negocio da administracao de roles |

### Variaveis de ambiente

A conexao com o banco eh resolvida nesta ordem:

1. `DATABASE_URL`
2. `POSTGRES_URL`

Variaveis relevantes para a aplicacao:

| Variavel | Obrigatoria | Finalidade |
| --- | --- | --- |
| `DATABASE_URL` | Sim, se `POSTGRES_URL` nao existir | String principal de conexao PostgreSQL |
| `POSTGRES_URL` | Opcional | Fallback de conexao, comum em projetos ligados ao Vercel Postgres |
| `APP_NAME` | Recomendado | Nome exibido pela aplicacao |
| `DB_VERSION` | Recomendado | Versao alvo do schema; o padrao atual eh `1.1` |
| `AUTH_SESSION_SECRET` | Sim para login | Segredo para assinar o cookie de sessao; minimo de 32 caracteres |
| `AUTH_SESSION_TTL_HOURS` | Opcional | Duracao da sessao em horas; padrao `12` |
| `AUTH_DEBUG_LOGIN_HASH` | Opcional | Quando `true`, exibe o painel de debug na tela de login em falhas de autenticacao |

## Modelo de dados

### Tabelas legadas

#### `app_meta`

Tabela de metadados da aplicacao e controle de versao do banco.

Campos principais:

- `prop char(20)` como chave primaria
- `string_value char(100)`
- `double_value real`
- `int_value int`

Chaves importantes:

- `app_name`
- `db_version`

#### `app_data`

Tabela de dados de exemplo exibidos na landing page e no bootstrap.

- `small_str char(20)` como chave primaria
- `large_str char(256)`
- `num real`
- `dt timestamp`

### Tabelas de autenticacao

#### `auth_roles`

- `id bigserial primary key`
- `name varchar(20) unique not null`
- `permissions text[] not null default '{}'`
- `is_system boolean not null default false`
- `created_at timestamp not null default current_timestamp`
- `updated_at timestamp not null default current_timestamp`

#### `auth_users`

- `id bigserial primary key`
- `login varchar(120) unique not null`
- `name varchar(60) not null`
- `role_id bigint not null references auth_roles(id)`
- `password_hash text not null`
- `is_active boolean not null default true`
- `last_login_at timestamp null`
- `created_at timestamp not null default current_timestamp`
- `updated_at timestamp not null default current_timestamp`

## Autenticacao e autorizacao

### Estrategia adotada

- autenticacao local, sem provedor externo
- login por email e senha
- senha armazenada com hash `scrypt`
- sessao em cookie `HttpOnly`
- uso de `Secure` em producao
- autorizacao baseada em role
- cada role guarda as permissoes em `text[]`

### Roles de sistema

O bootstrap do schema `1.1` cria duas roles obrigatorias:

- `adm`: acesso total, com permissao `*`
- `basic`: acesso minimo a `/`

### Usuario administrador padrao

Na primeira carga do banco, o bootstrap cria o usuario administrativo inicial:

- login: `adm@vercel`
- nome: `Administrador`
- senha inicial: `s4mp13Change`
- role: `adm`

Recomendacao: apos o primeiro acesso, troque a senha em `/change-password`.

### Administracao de usuarios

A tela `/admin/users` permite:

- criar usuarios com email, nome, role e senha inicial
- editar nome, role e status ativo/inativo
- redefinir senha de qualquer usuario
- consultar ultimo login e data de atualizacao

Regras de seguranca implementadas:

- a sessao admin atual nao pode trocar a propria role por essa tela
- a sessao admin atual nao pode se desativar por essa tela
- o ultimo admin ativo nao pode ser desativado nem perder acesso administrativo

### Administracao de roles

A tela `/admin/roles` permite:

- criar roles customizadas
- selecionar as rotas protegidas permitidas para cada role
- editar as permissoes de roles existentes
- acompanhar quantidade de usuarios vinculados e usuarios ativos

Regras de seguranca implementadas:

- as roles de sistema `adm` e `basic` nao podem ser renomeadas
- a role `adm` sempre preserva acesso total com `*`
- a role `basic` sempre preserva o acesso minimo a `/`
- apenas permissoes validas do catalogo de rotas protegidas podem ser salvas

## Bootstrap do banco

### Comportamento da primeira execucao

Na primeira execucao, a rota `/db_bootstrap` fica desbloqueada ate que o banco tenha sido criado e alinhado com o schema configurado.

Na pratica isso significa:

- antes de existir schema valido, a pagina pode ser aberta sem login para permitir a criacao inicial do banco
- esse fluxo cria `app_meta`, `app_data`, `auth_roles` e `auth_users`, alem dos seeds obrigatorios
- depois que o banco passa a estar pronto no schema `1.1`, `/db_bootstrap` deixa de ser uma tela aberta e passa a exigir um usuario autenticado com role `adm`

Esse comportamento existe para evitar um ciclo impossivel no primeiro deploy: o login depende do banco pronto, mas o banco ainda precisa ser criado.

### Fluxo do `db_bootstrap`

A pagina `/db_bootstrap`:

1. exige `DATABASE_URL` ou `POSTGRES_URL`
2. inspeciona se `app_meta` e `app_data` existem
3. recria o schema completo quando as tabelas base estao ausentes
4. recria o schema quando `db_version` esta ausente
5. executa a migracao `1.0 -> 1.1` quando necessario
6. garante as roles de sistema e o admin padrao
7. exibe um snapshot do conteudo atual de `app_meta` e `app_data`

## Debug de login com `AUTH_DEBUG_LOGIN_HASH`

O login possui um painel de debug que ajuda a diagnosticar falhas de autenticacao, especialmente quando o banco acabou de ser recriado ou quando existe duvida sobre a senha salva.

Para habilitar explicitamente o debug por variavel de ambiente, defina:

```bash
AUTH_DEBUG_LOGIN_HASH=true
```

Exemplo de `.env.local`:

```bash
DATABASE_URL=postgres://...
APP_NAME=Vercel NextJs sample
DB_VERSION=1.1
AUTH_SESSION_SECRET=uma-chave-com-pelo-menos-32-caracteres
AUTH_DEBUG_LOGIN_HASH=true
```

Com essa propriedade habilitada, quando uma tentativa de login falha a tela mostra:

- login normalizado
- indicacao se o usuario foi encontrado
- indicacao se a senha enviada confere com o hash salvo
- status ativo/inativo do usuario
- role encontrada
- hash gerado na tentativa atual
- hash armazenado no banco
- etapa da action e observacoes de diagnostico

Observacoes importantes:

- em ambiente nao produtivo o debug ja pode aparecer por padrao; `AUTH_DEBUG_LOGIN_HASH=true` eh a forma explicita de garantir essa exibicao
- o hash gerado em cada tentativa usa salt aleatorio, entao ele nao deve ser comparado visualmente com o hash salvo no banco
- o campo mais importante para validar a senha eh `passwordMatchesStoredHash`
- se o banco acabou de ser recriado, rode `/db_bootstrap` antes de testar o login

## Operacao

### Setup recomendado

1. Clone o repositorio.
2. Rode `npm install`.
3. Crie o `.env.local` com `DATABASE_URL` ou `POSTGRES_URL`.
4. Defina `AUTH_SESSION_SECRET` com pelo menos 32 caracteres.
5. Opcionalmente defina `APP_NAME`, `DB_VERSION`, `AUTH_SESSION_TTL_HOURS` e `AUTH_DEBUG_LOGIN_HASH`.
6. Rode `npm run dev`.
7. Abra `/db_bootstrap` na primeira execucao para criar o banco e os seeds.
8. Entre com `adm@vercel` / `s4mp13Change`.
9. Troque a senha do admin e ajuste usuarios e roles conforme necessario.

### Comandos uteis

```bash
npm install
npm run dev
npm run build
npm run check:deployment
```

`npm run check:deployment` valida a presenca das variaveis principais antes do deploy.

## Rotas principais

| Rota | Tipo | Finalidade |
| --- | --- | --- |
| `/` | Protegida | Landing page principal |
| `/login` | Publica | Entrada para autenticacao |
| `/logout` | Protegida | Encerramento da sessao |
| `/change-password` | Protegida | Troca de senha do usuario autenticado |
| `/db_bootstrap` | Especial | Bootstrap aberto na primeira execucao; depois restrito a admin |
| `/admin/users` | Protegida | Administracao de usuarios |
| `/admin/roles` | Protegida | Administracao de roles |
| `/api/health` | Protegida | Diagnostico de ambiente e readiness |
| `/relatorio-contabil` | Publica reservada | Rota publica prevista para evolucao futura |

## Fluxo da aplicacao

### Landing page `/`

1. le o ambiente ativo
2. redireciona para `/db_bootstrap` se o banco nao estiver pronto
3. valida a versao do schema configurado
4. carrega `app_name`, `db_version` e `app_data`
5. renderiza o dashboard principal

### Login `/login`

1. exige banco pronto e `AUTH_SESSION_SECRET` valido
2. valida email e senha
3. autentica em `auth_users`
4. grava a sessao assinada em cookie
5. redireciona para `/`

### Health `/api/health`

1. exige usuario autenticado
2. exige permissao para `/api/health`
3. retorna diagnostico de ambiente, conectividade e estado do schema

## Desenvolvimento de novas features

Ao usar este repositorio como base para outra app:

- atualize `lib/app-config.ts`
- preserve `app_meta`, pois ele controla a versao do banco
- implemente novas migracoes em `lib/bootstrap.ts`
- aumente `DB_VERSION` sempre que o schema mudar
- mantenha o fluxo de bootstrap como porta de entrada para preparar bancos vazios

## Documentacao adicional

- [docs/setup.md](docs/setup.md)
