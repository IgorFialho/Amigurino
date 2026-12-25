import "server-only";
import { siteUrl } from "./payments";

/**
 * Envio de e-mail pela API do Brevo (https://developers.brevo.com/reference/sendtransacemail).
 * Variáveis: BREVO_API_KEY (começa com "xkeysib-") e EMAIL_FROM (um remetente já
 * confirmado no Brevo, ex.: loja@gmail.com ou "Amigurino" <loja@gmail.com>).
 */
function config() {
  const apiKey = process.env.BREVO_API_KEY?.trim();
  const from = parseFrom(process.env.EMAIL_FROM ?? "");
  if (!apiKey || !from) return null;
  return { apiKey, from };
}

function parseFrom(raw: string): { name: string; email: string } | null {
  const m = raw.trim().match(/^(?:"?([^"<]*?)"?\s*<)?\s*([^<>\s"]+@[^<>\s"]+)\s*>?$/);
  if (!m) return null;
  return { name: m[1]?.trim() || "Amigurino", email: m[2] };
}

/** E-mail configurado? Sem ele, "Esqueci minha senha" avisa que está indisponível. */
export function emailEnabled() {
  return !!config() || process.env.EMAIL_DEV_LOG === "1";
}

/** Situação para o /api/health (nunca mostra a chave). */
export function emailStatus() {
  if (!process.env.BREVO_API_KEY) return false;
  if (!process.env.BREVO_API_KEY.trim().startsWith("xkeysib-")) return "inválido (a chave da API começa com xkeysib-)";
  if (!parseFrom(process.env.EMAIL_FROM ?? "")) return "falta EMAIL_FROM (o remetente confirmado no Brevo)";
  return "ok";
}

export async function sendEmail({ to, subject, html, text }: { to: { email: string; name?: string }; subject: string; html: string; text: string }) {
  const cfg = config();
  if (!cfg) {
    if (process.env.EMAIL_DEV_LOG === "1") {
      console.log(`\n[e-mail de teste] para ${to.email}\nassunto: ${subject}\n${text}\n`);
      return;
    }
    throw new Error("Envio de e-mail não configurado (BREVO_API_KEY / EMAIL_FROM)");
  }
  const res = await fetch("https://api.brevo.com/v3/smtp/email", {
    method: "POST",
    headers: { "api-key": cfg.apiKey, "content-type": "application/json", accept: "application/json" },
    // Com remetente Gmail/Hotmail o Brevo troca o "de" por um endereço @brevosend.com;
    // o replyTo garante que respostas da cliente cheguem no e-mail da loja.
    body: JSON.stringify({ sender: cfg.from, replyTo: cfg.from, to: [to], subject, htmlContent: html, textContent: text, tags: ["senha"] }),
    signal: AbortSignal.timeout(15_000),
  });
  if (!res.ok) {
    // ex.: 401 chave errada · 400 remetente não confirmado · "unrecognised IP address" = bloqueio de IP ligado
    const body = (await res.text().catch(() => "")).slice(0, 300);
    throw new Error(`Brevo respondeu ${res.status}: ${body}`);
  }
}

/* ---------------- modelo ---------------- */

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

function layout(title: string, body: string) {
  const base = siteUrl();
  return `<!doctype html>
<html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(title)}</title></head>
<body style="margin:0;padding:0;background:#fffaf3;font-family:Arial,Helvetica,sans-serif;color:#2a1736">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#fffaf3;padding:32px 12px">
    <tr><td align="center">
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:480px">
        <tr><td align="center" style="padding-bottom:20px">
          <a href="${base}" style="text-decoration:none"><img src="${base}/brand/logo-clara.png" alt="Amigurino" width="200" style="display:block;width:200px;max-width:70%;height:auto;border:0"></a>
        </td></tr>
        <tr><td style="background:#ffffff;border:2px solid #2a1736;border-radius:24px;padding:32px 28px">
          ${body}
        </td></tr>
        <tr><td align="center" style="padding-top:20px;font-size:12px;line-height:18px;color:#5d4a69">
          Amigurino · amigurumis feitos à mão<br>Se você não pediu este e-mail, pode ignorá-lo com segurança.
        </td></tr>
      </table>
    </td></tr>
  </table>
</body></html>`;
}

export function resetPasswordMessage(name: string, link: string) {
  const first = esc(name.split(" ")[0] || "");
  return {
    subject: "Crie uma nova senha na Amigurino",
    text: `Oi${first ? `, ${first}` : ""}!\n\nRecebemos um pedido para trocar a senha da sua conta na Amigurino.\nAbra o link para criar uma nova senha (vale por 1 hora):\n\n${link}\n\nSe não foi você, ignore este e-mail — sua senha continua a mesma.`,
    html: layout(
      "Nova senha",
      `<h1 style="margin:0 0 8px;font-size:24px;line-height:30px">Oi${first ? `, ${first}` : ""}! 🧶</h1>
       <p style="margin:0 0 24px;font-size:16px;line-height:24px;color:#5d4a69">Recebemos um pedido para trocar a senha da sua conta. Toque no botão para criar uma nova:</p>
       <table role="presentation" cellpadding="0" cellspacing="0" style="margin:0 auto"><tr><td style="background:#2a1736;border-radius:999px">
         <a href="${esc(link)}" style="display:inline-block;padding:14px 28px;font-size:16px;font-weight:bold;color:#fffaf3;text-decoration:none">Criar nova senha</a>
       </td></tr></table>
       <p style="margin:24px 0 0;font-size:14px;line-height:20px;color:#5d4a69">O link vale por <strong>1 hora</strong> e só pode ser usado uma vez. Se não foi você, ignore este e-mail — sua senha continua a mesma.</p>
       <p style="margin:16px 0 0;font-size:12px;line-height:18px;color:#5d4a69;word-break:break-all">Se o botão não funcionar, copie este endereço no navegador:<br>${esc(link)}</p>`,
    ),
  };
}
