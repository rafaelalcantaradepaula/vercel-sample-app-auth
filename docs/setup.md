# Guia de Setup na Vercel

## Visao geral

Este projeto eh uma aplicacao `Next.js` preparada para rodar na `Vercel` com `Vercel Postgres` e autenticacao propria.

A aplicacao:

- renderiza uma landing page protegida em `/`
- inicializa e migra o banco em `/db_bootstrap`
- oferece login por email e senha
- grava sessao em cookie `HttpOnly`
- controla acesso por roles e permissoes por rota
- expoe administracao de usuarios e roles
- disponibiliza um endpoint protegido de readiness em `/api/health`

## Pre-requisitos

Antes do deploy, garanta:

- um repositorio Git com este projeto
- acesso a uma conta da `Vercel`
- permissao para criar ou vincular um banco `Vercel Postgres`

## Criar o projeto na Vercel

1. Abra o dashboard da `Vercel`.
2. Importe o repositorio Git.
3. Deixe a `Vercel` detectar o framework como `Next.js`.
4. Mantenha o diretorio raiz padrao, salvo se a estrutura do repositorio for diferente.
5. Salve o projeto.

## Vincular o banco de dados

1. Abra o projeto na `Vercel`.
2. Acesse a secao `Storage`.
3. Crie ou vincule um banco `Vercel Postgres`.
4. Confirme que a string de conexao foi adicionada nas variaveis de ambiente do projeto.

A aplicacao aceita:

- `DATABASE_URL`
- `POSTGRES_URL`

Quando as duas existem, `DATABASE_URL` tem prioridade.

## Configurar as variaveis de ambiente

Cadastre as variaveis abaixo em `Preview` e `Production`.

| Variavel | Obrigatoria | Exemplo | Observacoes |
| --- | --- | --- | --- |
| `DATABASE_URL` | Sim, se `POSTGRES_URL` nao existir | `postgres://user:password@host:5432/db` | String principal de conexao |
| `POSTGRES_URL` | Opcional | Valor fornecido pela Vercel Postgres | Fallback quando `DATABASE_URL` nao estiver preenchida |
| `APP_NAME` | Recomendado | `Vercel NextJs sample` | Nome exibido na aplicacao |
| `DB_VERSION` | Recomendado | `1.1` | Versao alvo do schema; o padrao atual eh `1.1` |
| `AUTH_SESSION_SECRET` | Sim para autenticacao | `uma-chave-com-pelo-menos-32-caracteres` | Obrigatoria para assinar a sessao; minimo de 32 caracteres |
| `AUTH_SESSION_TTL_HOURS` | Opcional | `12` | Duracao da sessao em horas |
| `AUTH_DEBUG_LOGIN_HASH` | Opcional | `true` | Exibe painel de debug na tela de login para falhas de autenticacao |

Exemplo para `.env.local`:

```bash
DATABASE_URL=postgres://USER:PASSWORD@HOST:5432/DB_NAME
POSTGRES_URL=
APP_NAME=Vercel NextJs sample
DB_VERSION=1.1
AUTH_SESSION_SECRET=replace-with-at-least-32-characters
AUTH_SESSION_TTL_HOURS=12
AUTH_DEBUG_LOGIN_HASH=true
```

## Configuracao da autenticacao

### O que eh obrigatorio para o login funcionar

O login so fica disponivel quando todos os itens abaixo estao prontos:

- `DATABASE_URL` ou `POSTGRES_URL` configurada
- `AUTH_SESSION_SECRET` configurada
- `AUTH_SESSION_SECRET` com pelo menos 32 caracteres
- banco bootstrapado no schema `1.1`

Se algum desses itens faltar, a pagina `/login` exibe um aviso em vez do formulario.

### Comportamento do cookie de sessao

- o cookie de sessao eh `HttpOnly`
- em producao o cookie eh marcado como `Secure`
- o tempo de expiracao usa `AUTH_SESSION_TTL_HOURS`, com padrao `12`

### Como habilitar o debug de login

Para exibir o painel de diagnostico nas falhas de login, defina:

```bash
AUTH_DEBUG_LOGIN_HASH=true
```

Com o debug habilitado, a tela de login pode mostrar:

- login normalizado
- indicacao se o usuario foi encontrado
- indicacao se a senha enviada confere com o hash salvo
- status ativo/inativo do usuario
- role encontrada
- hash gerado na tentativa atual
- hash armazenado no banco
- etapa da action e observacoes de diagnostico

Notas importantes:

- em ambiente nao produtivo esse debug ja pode aparecer por padrao
- o hash gerado em cada tentativa usa salt aleatorio e nao deve ser comparado visualmente com o hash salvo
- o campo mais importante para validar a senha eh `passwordMatchesStoredHash`

## Primeiro bootstrap e primeiro login

### Comportamento da primeira execucao

Na primeira execucao, `/db_bootstrap` fica desbloqueado ate que o banco tenha sido criado e esteja alinhado com o schema configurado.

Isso evita um bloqueio circular:

- o login depende do banco pronto
- o banco precisa ser criado antes do primeiro login

Depois que o banco estiver pronto no schema `1.1`, `/db_bootstrap` passa a exigir sessao autenticada com role `adm`.

### Usuario administrador inicial

O bootstrap cria os seeds de autenticacao obrigatorios:

- role `adm`, com acesso total
- role `basic`, com acesso minimo a `/`
- usuario admin inicial com login `adm@vercel`
- senha inicial do admin: `s4mp13Change`

Recomendacao: troque a senha logo apos o primeiro acesso em `/change-password`.

### Sequencia recomendada de primeira configuracao

1. Publique ou rode a app com as variaveis de ambiente configuradas.
2. Abra `/db_bootstrap`.
3. Aguarde a criacao do schema e dos seeds obrigatorios.
4. Abra `/login`.
5. Entre com `adm@vercel` e a senha `s4mp13Change`.
6. Troque a senha do administrador.
7. Revise as roles em `/admin/roles`.
8. Cadastre os usuarios necessarios em `/admin/users`.

## Configuracoes recomendadas da Vercel

- Framework preset: `Next.js`
- Install command: `npm install`
- Build command: `npm run build`
- Node version: use a versao compativel com `Next.js 16`

## Fluxo de deploy

1. Envie a branch desejada.
2. Deixe a `Vercel` criar o deploy de `Preview`.
3. Confirme se as variaveis de ambiente foram carregadas.
4. Abra `/db_bootstrap` se o banco ainda nao tiver sido inicializado.
5. Abra `/login` e valide o acesso inicial.
6. Acesse `/` e confirme a landing page.
7. Promova ou faca merge para `Production`.

## Checklist de verificacao

Depois do deploy, valide:

1. `/db_bootstrap` executa corretamente na primeira carga.
2. o usuario `adm@vercel` consegue entrar com a senha inicial.
3. `/change-password` permite trocar a senha do admin.
4. `/admin/users` abre para a role `adm`.
5. `/admin/roles` abre para a role `adm`.
6. `/` carrega a landing page protegida apos o login.
7. `/api/health` retorna `ok: true` quando acessado por sessao com permissao para `/api/health`.
8. o menu superior mostra apenas os links permitidos para a sessao autenticada.

## Validacao local

Voce pode validar parte do ambiente localmente com:

```bash
npm run check:deployment
```

Esse comando valida:

- `DATABASE_URL` ou `POSTGRES_URL`
- `APP_NAME`
- `DB_VERSION`

Observacao: ele nao valida `AUTH_SESSION_SECRET` nem `AUTH_DEBUG_LOGIN_HASH`, entao a configuracao de autenticacao ainda precisa ser conferida manualmente.

## Troubleshooting

### Login indisponivel

Se `/login` nao mostrar o formulario:

- confirme `DATABASE_URL` ou `POSTGRES_URL`
- confirme `AUTH_SESSION_SECRET`
- confirme que `AUTH_SESSION_SECRET` possui ao menos 32 caracteres
- execute `/db_bootstrap` para criar o schema `1.1`

### `/db_bootstrap` ainda abre sem login

Se `/db_bootstrap` continuar acessivel sem autenticacao:

- verifique se o banco realmente foi criado
- confirme se o schema atual bate com `DB_VERSION`
- confirme se `auth_roles` e `auth_users` foram criadas

Quando o banco estiver alinhado, a rota passa a ser restrita a admin.

### `/api/health` retorna `401` ou `403`

Se `/api/health` falhar apos o login:

- `401` indica ausencia de sessao autenticada
- `403` indica que a role atual nao possui permissao para `/api/health`
- revise as permissoes da role em `/admin/roles`

### Home redireciona para `/db_bootstrap`

Se `/` redirecionar para `/db_bootstrap`:

- verifique se o banco esta acessivel
- verifique se `app_meta` e `app_data` existem
- verifique se `app_meta.db_version` corresponde a `DB_VERSION`
- se o projeto acabou de subir de `1.0` para `1.1`, execute o bootstrap para aplicar a migracao

### Build em ambiente restrito

Se `npm install` ou `npm run build` nao puderem rodar em um ambiente travado, faca a validacao dentro da `Vercel` ou em uma maquina com acesso ao registry do npm.
