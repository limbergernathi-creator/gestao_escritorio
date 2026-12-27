// enviar-avisos: envia a fila de e-mails do sistema de gestão.
//
// A fila nasce no navegador (Configurações > Avisos, preferência e-mail
// ligada) e sincroniza para a tabela `docs` do Supabase com
// coll = 'emailFila' e data.status = 'pendente'. Esta função lê os
// pendentes, envia pelo provedor configurado e marca cada item como
// 'enviada' ou 'erro' na mesma linha, então o sistema mostra o resultado
// na lista da fila. Rodar de novo não duplica: só 'pendente' é enviado.
//
// Segredos (Edge Functions > Secrets no painel, nunca no código):
//   RESEND_API_KEY  chave do provedor de e-mail (ex.: Resend)
//   EMAIL_FROM      remetente verificado, ex.: "Escritório <avisos@seu-dominio.com.br>"
// SUPABASE_URL e SUPABASE_SERVICE_ROLE_KEY já vêm do ambiente da função.
//
// Sem RESEND_API_KEY a função responde 503 e não envia nada: é o estado
// esperado até o provedor ser ligado. Não usar o e-mail padrão de
// autenticação do Supabase para avisos: ele limita convite/senha a
// 2 e-mails por hora no projeto todo.

import { createClient } from "jsr:@supabase/supabase-js@2";

const LOTE = 20; // por execução; o agendamento chama de novo

Deno.serve(async () => {
  const apiKey = Deno.env.get("RESEND_API_KEY");
  const from = Deno.env.get("EMAIL_FROM");
  if (!apiKey || !from) {
    return Response.json(
      { erro: "RESEND_API_KEY e EMAIL_FROM ainda não configurados nos Secrets." },
      { status: 503 },
    );
  }

  const supabase = createClient(
    Deno.env.get("SUPABASE_URL")!,
    Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
  );

  const { data: linhas, error } = await supabase
    .from("docs")
    .select("id, data")
    .eq("coll", "emailFila")
    .eq("data->>status", "pendente")
    .limit(LOTE);
  if (error) return Response.json({ erro: error.message }, { status: 500 });

  let enviadas = 0, erros = 0;
  for (const linha of linhas ?? []) {
    const item = linha.data ?? {};
    const para = String(item.paraEmail ?? "").trim();
    let status = "enviada", detalhe = "";
    if (!para) {
      status = "sem-destinatario";
    } else {
      try {
        const r = await fetch("https://api.resend.com/emails", {
          method: "POST",
          headers: {
            "Authorization": `Bearer ${apiKey}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            from,
            to: [para],
            subject: item.assunto ?? "Aviso do escritório",
            text: item.corpo ?? "",
          }),
        });
        if (!r.ok) {
          status = "erro";
          detalhe = `provedor respondeu ${r.status}: ${(await r.text()).slice(0, 300)}`;
        }
      } catch (e) {
        status = "erro";
        detalhe = String(e).slice(0, 300);
      }
    }
    const novo = {
      ...item,
      status,
      tentativas: (Number(item.tentativas) || 0) + 1,
      ...(status === "enviada" ? { enviadoEm: new Date().toISOString() } : {}),
      ...(detalhe ? { erroDetalhe: detalhe } : {}),
    };
    const { error: upErr } = await supabase
      .from("docs")
      .update({ data: novo, updated_at: new Date().toISOString() })
      .eq("coll", "emailFila")
      .eq("id", linha.id);
    if (upErr) erros++;
    else if (status === "enviada") enviadas++;
    else if (status === "erro") erros++;
  }

  return Response.json({ pendentes: linhas?.length ?? 0, enviadas, erros });
});
