// Templates provisórios em HTML, usados até os templates originais
// (antes hospedados no SendGrid) serem trazidos para o código.

export interface EmailContent {
  subject: string;
  html: string;
  text: string;
}

const BRAND_NAME = "Credits Brasil";
const BRAND_COLOR = "#0B3D91";

function escapeHtml(value: string | number) {
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function layout(title: string, body: string) {
  const year = new Date().getFullYear();

  return `<!doctype html>
<html lang="pt-BR">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>${escapeHtml(title)}</title>
  </head>
  <body style="margin:0;padding:0;background:#f4f5f7;font-family:Arial,Helvetica,sans-serif;color:#1f2937;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f4f5f7;padding:24px 12px;">
      <tr>
        <td align="center">
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#ffffff;border-radius:8px;overflow:hidden;">
            <tr>
              <td style="background:${BRAND_COLOR};padding:20px 32px;color:#ffffff;font-size:20px;font-weight:bold;">
                ${BRAND_NAME}
              </td>
            </tr>
            <tr>
              <td style="padding:32px;font-size:15px;line-height:1.6;">
                ${body}
              </td>
            </tr>
            <tr>
              <td style="padding:16px 32px;background:#f9fafb;color:#6b7280;font-size:12px;text-align:center;">
                Este é um e-mail automático, por favor não responda.<br />
                &copy; ${year} ${BRAND_NAME}. Todos os direitos reservados.
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`;
}

function button(url: string, label: string) {
  const safeUrl = escapeHtml(url);
  return `<p style="margin:28px 0;text-align:center;">
    <a href="${safeUrl}" style="display:inline-block;background:${BRAND_COLOR};color:#ffffff;text-decoration:none;padding:12px 28px;border-radius:6px;font-weight:bold;">${escapeHtml(label)}</a>
  </p>`;
}

function credentialsBox(rows: Array<[string, string]>) {
  const items = rows
    .map(
      ([label, value]) =>
        `<tr>
          <td style="padding:6px 0;color:#6b7280;width:140px;">${escapeHtml(label)}</td>
          <td style="padding:6px 0;font-weight:bold;font-family:Consolas,monospace;">${escapeHtml(value)}</td>
        </tr>`,
    )
    .join("");

  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f3f4f6;border-radius:6px;padding:12px 16px;margin:20px 0;">${items}</table>`;
}

export function passwordResetCodeTemplate(input: {
  userName: string;
  verificationCode: string;
  expirationMinutes: number;
}): EmailContent {
  const minutesLabel = `${input.expirationMinutes} ${input.expirationMinutes === 1 ? "minuto" : "minutos"}`;

  const body = `
    <p>Olá, ${escapeHtml(input.userName)}!</p>
    <p>Recebemos uma solicitação para redefinir a sua senha. Use o código abaixo para continuar:</p>
    <p style="margin:28px 0;text-align:center;">
      <span style="display:inline-block;font-size:32px;letter-spacing:8px;font-weight:bold;font-family:Consolas,monospace;background:#f3f4f6;padding:14px 24px;border-radius:6px;">${escapeHtml(input.verificationCode)}</span>
    </p>
    <p>Este código expira em <strong>${escapeHtml(minutesLabel)}</strong>.</p>
    <p>Se você não solicitou a redefinição de senha, ignore este e-mail.</p>`;

  return {
    subject: "Código de redefinição de senha",
    html: layout("Código de redefinição de senha", body),
    text: [
      `Olá, ${input.userName}!`,
      "",
      "Recebemos uma solicitação para redefinir a sua senha.",
      `Seu código de verificação: ${input.verificationCode}`,
      `Este código expira em ${minutesLabel}.`,
      "",
      "Se você não solicitou a redefinição de senha, ignore este e-mail.",
    ].join("\n"),
  };
}

export function adminWelcomeTemplate(input: {
  name: string;
  email: string;
  temporaryPassword: string;
  loginUrl: string;
}): EmailContent {
  const greeting = input.name ? `Olá, ${escapeHtml(input.name)}!` : "Olá!";

  const body = `
    <p>${greeting}</p>
    <p>Sua conta de administrador foi criada. Utilize as credenciais abaixo para acessar o painel:</p>
    ${credentialsBox([
      ["E-mail", input.email],
      ["Senha temporária", input.temporaryPassword],
    ])}
    <p>Por segurança, altere sua senha no primeiro acesso.</p>
    ${button(input.loginUrl, "Acessar o painel")}
    <p style="font-size:13px;color:#6b7280;">Se o botão não funcionar, acesse: <a href="${escapeHtml(input.loginUrl)}" style="color:${BRAND_COLOR};">${escapeHtml(input.loginUrl)}</a></p>`;

  return {
    subject: `Bem-vindo(a) ao painel administrativo ${BRAND_NAME}`,
    html: layout("Bem-vindo(a)", body),
    text: [
      input.name ? `Olá, ${input.name}!` : "Olá!",
      "",
      "Sua conta de administrador foi criada.",
      `E-mail: ${input.email}`,
      `Senha temporária: ${input.temporaryPassword}`,
      "",
      "Por segurança, altere sua senha no primeiro acesso.",
      `Acesse: ${input.loginUrl}`,
    ].join("\n"),
  };
}

export function userWelcomeTemplate(input: {
  userName: string;
  loginType: string;
  login: string;
  temporaryPassword: string;
  loginUrl: string;
}): EmailContent {
  const body = `
    <p>Olá, ${escapeHtml(input.userName)}!</p>
    <p>Seu acesso ao sistema ${BRAND_NAME} foi criado. Utilize as credenciais abaixo para entrar:</p>
    ${credentialsBox([
      [input.loginType, input.login],
      ["Senha temporária", input.temporaryPassword],
    ])}
    <p>Por segurança, altere sua senha no primeiro acesso.</p>
    ${button(input.loginUrl, "Acessar o sistema")}
    <p style="font-size:13px;color:#6b7280;">Se o botão não funcionar, acesse: <a href="${escapeHtml(input.loginUrl)}" style="color:${BRAND_COLOR};">${escapeHtml(input.loginUrl)}</a></p>`;

  return {
    subject: `Bem-vindo(a) ao sistema ${BRAND_NAME}`,
    html: layout("Bem-vindo(a)", body),
    text: [
      `Olá, ${input.userName}!`,
      "",
      `Seu acesso ao sistema ${BRAND_NAME} foi criado.`,
      `${input.loginType}: ${input.login}`,
      `Senha temporária: ${input.temporaryPassword}`,
      "",
      "Por segurança, altere sua senha no primeiro acesso.",
      `Acesse: ${input.loginUrl}`,
    ].join("\n"),
  };
}
