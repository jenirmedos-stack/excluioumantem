# excluioumantem

O chat decide o destino do jogo de Roblox do El Gato. Cada participante pode trocar de lado durante a votação, acompanhar a apuração e conversar na sala pública. Brincadeira não oficial da comunidade.

React e TypeScript compõem a interface. O Vite gera os arquivos estáticos publicados pelo GitHub Pages. O Supabase cuida das identidades anônimas, dos votos, das mensagens, da moderação e das atualizações em tempo real.

## Preparar o Supabase

1. Crie um projeto no plano Free. Em **Authentication → Sign In / Providers**, habilite as entradas anônimas. Mantenha o provedor de e-mail habilitado para a conta da moderação. [Autenticação anônima](https://supabase.com/docs/guides/auth/auth-anonymous)
2. Em **SQL Editor**, abra uma nova consulta, execute `supabase/migrations/001_tribunal.sql` e depois `supabase/migrations/002_apelido.sql` em um projeto vazio. Se já aplicou a primeira migração, execute apenas a segunda para habilitar os apelidos no chat. A migração prepara os dados, as funções, as políticas e a publicação Realtime. Preserve o esquema `private` fora dos esquemas expostos pela Data API. [Postgres Changes](https://supabase.com/docs/guides/realtime/postgres-changes)
3. Abra **Connect** e copie a URL do projeto e a chave pública *publishable*. O código entregue aos visitantes pode ler todas as variáveis `VITE_*`. Guarde a senha do banco e as chaves `secret` e `service_role` exclusivamente em ambiente administrativo. [Chaves de API do Supabase](https://supabase.com/docs/guides/getting-started/api-keys)
4. Em **Authentication → URL Configuration**, defina **Site URL** como `https://USUARIO.github.io/excluioumantem/`, substituindo `USUARIO` pelo dono do repositório.

### Habilitar a moderação

Em **Authentication → Users → Add user → Create new user**, crie uma conta da moderação com e-mail e senha, confirme o e-mail nessa tela e copie o **User UID**. No SQL Editor, substitua `COLE_O_UID` pelo identificador copiado e execute:

```sql
insert into private.admins (user_id)
values ('COLE_O_UID'::uuid)
on conflict do nothing;
```

Abra `/excluioumantem/#admin` no mesmo host do site e entre com a conta criada. Para revogar o acesso de uma pessoa, execute no SQL Editor:

```sql
delete from private.admins where user_id = 'COLE_O_UID'::uuid;
```

Alterar a pergunta zera os votos anteriores. Para interromper e retomar a mesma rodada com o placar preservado, use os controles de encerramento e reabertura.

### Ativar CAPTCHA

Crie um widget gratuito do Cloudflare Turnstile para o hostname `USUARIO.github.io`. Em **Authentication → Bot and Abuse Protection** do Supabase, ative a proteção CAPTCHA, selecione **Turnstile** e salve a chave secreta do widget. Preencha **apenas a chave de site** em `VITE_TURNSTILE_SITE_KEY`. Para um ambiente local com CAPTCHA, autorize também o hostname local no widget de desenvolvimento. [Configurar CAPTCHA no Supabase](https://supabase.com/docs/guides/auth/auth-captcha)

## Rodar no computador

Use Node.js 22.12 ou mais recente e npm. Na pasta do projeto, abra o PowerShell e execute

```powershell
npm ci
Copy-Item .env.example .env.local
```

Para experimentar no computador antes de criar contas, deixe as variáveis vazias e execute `npm run dev`. Acesse o endereço local indicado pelo Vite em dois perfis de navegador separados. O servidor de desenvolvimento compartilha um banco PGlite em memória, aplica a migração e transmite as alterações por eventos do servidor. Os dados dessa sala são descartados ao parar o processo.

Para usar o serviço hospedado, preencha `.env.local` com as chaves **do mesmo projeto**.

| Variável | Valor |
| --- | --- |
| `VITE_SUPABASE_URL` | URL do projeto, por exemplo `https://SEU_PROJETO.supabase.co` |
| `VITE_SUPABASE_PUBLISHABLE_KEY` | Chave pública do projeto |
| `VITE_TURNSTILE_SITE_KEY` | Chave de site do widget, quando o CAPTCHA estiver habilitado |

Execute `npm run dev` e abra o endereço indicado pelo Vite com o caminho `/excluioumantem/`. Reinicie o Vite sempre que alterar `.env.local`.

Para trabalhar com dados descartáveis, use Docker e a CLI do Supabase na pasta deste repositório. Execute `supabase start` e copie de `supabase status` a URL da API local e a chave pública para `.env.local`. O Studio local, indicado na mesma saída, permite criar a conta da moderação. [Desenvolvimento local com Supabase](https://supabase.com/docs/guides/local-development)

## Publicar no GitHub Pages

1. Em sua conta no GitHub, crie um repositório **público** vazio chamado `excluioumantem`. Use a branch `main`.
2. Em **Settings → Secrets and variables → Actions → Variables**, adicione as duas variáveis obrigatórias da tabela acima. Se ativou CAPTCHA, adicione também a chave de site. Essas variáveis são incorporadas ao frontend durante o build.
3. Em **Settings → Pages → Build and deployment → Source**, escolha **GitHub Actions**. [Configuração oficial do GitHub Pages](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site)
4. Envie o projeto, incluindo os arquivos ocultos de configuração, para `main`. Para uma pasta nova, os comandos abaixo inicializam o Git e fazem o primeiro envio. Substitua `USUARIO` antes de executar.

```sh
git init -b main
git add .
git commit -m "Publica o tribunal da comunidade"
git remote add origin https://github.com/USUARIO/excluioumantem.git
git push -u origin main
```

5. Acompanhe o workflow na aba **Actions**. Após o deploy, abra a URL exibida em **Settings → Pages**, no formato `https://USUARIO.github.io/excluioumantem/`. Após atualizar variáveis, dispare um novo build para incluí-las nos arquivos publicados.

## Testar antes da live

Execute `npm test` para exercitar a migração PostgreSQL em PGlite e `npm run build` para verificar tipos e gerar a versão estática. Para o teste de interface, o Playwright usa o Google Chrome instalado no Windows. Em Linux ou macOS, instale o Chromium com `npx playwright install chromium`. No Linux, se faltarem bibliotecas, use `npx playwright install --with-deps chromium`.

Execute `npm run test:e2e` com a porta 4177 livre. O teste abre dois contextos independentes de navegador, incluindo uma tela de 360 pixels. Com as variáveis Supabase vazias, os votos e as mensagens de teste ficam na sala local em memória. Para validar a integração com Supabase Auth e Realtime, aponte `.env.local` para um projeto de teste com CAPTCHA desabilitado e repita o comando. Com o CAPTCHA habilitado, use dois navegadores e conclua o desafio manualmente. O roteiro abaixo também cobre as operações de moderação.

| Verificação manual | Resultado esperado |
| --- | --- |
| Em dois navegadores com perfis separados, anote o total e vote quase ao mesmo tempo em opções opostas. | Os dois mostram o mesmo placar, com dois votos a mais. |
| Troque o voto no primeiro navegador e recarregue a página. | Um voto migra de opção, o total permanece igual e a escolha persiste. |
| Entre no chat pelos dois perfis, envie um emoji e uma mensagem. | Ambos recebem a mensagem com o mesmo autor e horário. O contador considera cada identidade com atividade nos últimos 45 segundos e atualiza no próximo ciclo de sincronização. |
| Desconecte um dos navegadores, envie uma mensagem pelo outro e reconecte. | A conexão e a conversa se recuperam. |
| Denuncie uma mensagem e bloqueie o autor. | Quem bloqueou deixa de ver o conteúdo daquele participante. |
| Entre na administração com uma conta comum e depois com a conta autorizada. | Somente a conta autorizada consegue moderar. Teste comunicado fixado, modo lento, pausa do chat, exclusão e silenciamento no ambiente descartável. |
| Encerre a votação, tente votar com o outro perfil, reabra e vote de novo. | O banco rejeita o voto durante a pausa e aceita depois da reabertura. Reinicie os votos somente no ambiente de teste. |
| Confira a votação e o chat em tela estreita, com teclado e com movimento reduzido ativado. | Os controles permanecem acessíveis e o conteúdo cabe na largura da tela. |

O limite de voto acompanha a identidade autenticada. Quem apaga os dados do navegador ou entra por outro perfil pode receber uma nova identidade anônima. Use o CAPTCHA e os limites de autenticação para reduzir abuso durante a live.
