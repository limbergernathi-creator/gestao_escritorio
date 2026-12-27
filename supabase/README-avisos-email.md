# Avisos por e-mail: o que já está pronto e o passo que falta

## Já pronto no sistema (não precisa fazer nada)

- Em **Configurações > Avisos**, cada pessoa tem preferência por tipo de
  aviso: **sino** e/ou **e-mail**, salva no cadastro dela.
- Com o e-mail ligado, cada aviso novo entra na **fila de e-mails
  pendentes** (coleção `emailFila`, sincronizada para a tabela `docs` do
  Supabase com `coll = 'emailFila'`), sem duplicar.
- A lista da fila aparece na mesma tela, com status: pendente,
  sem destinatário, enviada, erro, cancelado.

Um site estático não envia e-mail sozinho do navegador. Quem envia é o
Supabase, e isso depende de um provedor de e-mail ligado por você no
painel. São dois caminhos diferentes, e os dois valem:

## Caminho 1 — SMTP próprio no Auth (convites e senha)

Resolve o limite dos e-mails de **convite e recuperação de senha**. O
serviço padrão do Supabase permite só **2 e-mails por hora no projeto
todo**; é esse limite que travou os convites. Com SMTP próprio, o limite
passa a ser o do provedor.

1. Crie conta num provedor de e-mail transacional (ex.: Resend, Brevo,
   Amazon SES) e verifique o domínio/remetente.
2. No painel do Supabase: **Authentication > Emails > SMTP Settings**,
   ligue **Enable Custom SMTP** e preencha host, porta, usuário, senha e
   remetente com os dados do provedor.
3. Teste **um** convite só e confira a caixa de entrada. Não teste em
   rajada: cada teste consome o limite enquanto o SMTP próprio não
   estiver ativo.

Isso **não** envia os avisos do sistema; só os e-mails de autenticação.

## Caminho 2 — Edge Function para os avisos (a fila)

É o que transforma a fila pendente em e-mail de verdade. O código já
está em `supabase/functions/enviar-avisos/index.ts`.

1. No provedor (ex.: Resend), crie uma API key e verifique o domínio.
2. No painel do Supabase: **Edge Functions > Create a new function**,
   nome `enviar-avisos`, cole o conteúdo de `index.ts` e faça o deploy.
3. Em **Edge Functions > Secrets**, cadastre:
   - `RESEND_API_KEY` = a chave do provedor
   - `EMAIL_FROM` = remetente verificado, ex.:
     `Escritório <avisos@seu-dominio.com.br>`
4. Agende a execução: **Database > Cron** (pg_cron + pg_net) chamando a
   função a cada 10 minutos, ou **Database > Webhooks** na tabela `docs`
   para insert/update com `coll = 'emailFila'`. O cron é mais simples e
   também retoma o que ficou pendente.
5. Teste com **um** aviso só: ligue o e-mail de um tipo para uma pessoa
   com endereço cadastrado, gere um aviso desse tipo, confira a fila em
   Configurações > Avisos e veja o status virar **enviada**.

Sem os Secrets, a função responde que falta configuração e **não envia
nada** — a fila só acumula como pendente, sem queimar limite nenhum.
