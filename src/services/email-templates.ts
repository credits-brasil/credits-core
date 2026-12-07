// Templates de e-mail enviados via Resend.
// O HTML é o mesmo dos templates que ficavam hospedados no SendGrid; a moldura
// (faixa, logo, card e rodapé) é comum e fica em `emailShell`.

export interface EmailContent {
  subject: string;
  html: string;
  text: string;
}

const PRIMARY_COLOR = "#243871";

// O arquivo foi salvo no WordPress com acentos decompostos (letra + acento combinante),
// então "Símbolo"/"Versão" precisam ir assim codificados; a forma comum (%C3%AD) cai num 301 para a home.
const CREDITS_LOGO_URL =
  "https://creditsbrasil.com.br/wp-content/uploads/2024/11/Si%CC%81mbolo-Credits_Versa%CC%83o-Positiva-1.png";

const TEXT_FOOTER = "Credits Brasil — Inteligência para Crédito, Risco e Cobrança.";

function escapeHtml(value: string | number) {
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

/** Moldura comum: faixa primária, logo, card branco e rodapé. */
function emailShell(input: { title: string; preview: string; content: string }) {
  const year = new Date().getFullYear();

  return `<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeHtml(input.title)}</title>
</head>
<body style="margin: 0; padding: 0; width: 100%; background-color: #f4f5f7; font-family: Arial, Helvetica, sans-serif; -webkit-font-smoothing: antialiased;">
  <!-- Preview exibido por alguns clientes de e-mail -->
  <div style="display: none; max-height: 0; overflow: hidden; opacity: 0; color: transparent;">
    ${escapeHtml(input.preview)}
  </div>

  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="width: 100%; background-color: #f4f5f7;">
    <tr>
      <td align="center" style="padding: 40px 16px;">

        <!-- CARD -->
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="width: 100%; max-width: 600px; background-color: #ffffff; border-radius: 12px; overflow: hidden; border: 1px solid #eeeeee;">

          <!-- LINHA PRIMÁRIA -->
          <tr>
            <td height="5" style="height: 5px; background-color: ${PRIMARY_COLOR}; font-size: 0; line-height: 0;">&nbsp;</td>
          </tr>

          <!-- LOGO -->
          <tr>
            <td align="center" style="padding: 36px 40px 20px 40px;">
              <img src="${CREDITS_LOGO_URL}" alt="Credits" width="90" style="display: block; width: 90px; max-width: 90px; height: auto; margin: 0 auto; border: 0; outline: none; text-decoration: none;" />
            </td>
          </tr>

          <!-- CONTEÚDO -->
          <tr>
            <td style="padding: 10px 48px 44px 48px;">
${input.content}
            </td>
          </tr>

          <!-- FOOTER -->
          <tr>
            <td align="center" style="padding: 28px 40px; background-color: #f8f8f8; border-top: 1px solid #eeeeee;">
              <p style="margin: 0 0 8px 0; color: #8a8a8a; font-size: 12px; line-height: 18px;">
                Este é um e-mail automático. Por favor, não responda.
              </p>
              <p style="margin: 0 0 8px 0; color: #8a8a8a; font-size: 12px; line-height: 18px;">
                © ${year} Credits Brasil. Todos os direitos reservados.
              </p>
              <p style="margin: 0; color: #a0a0a0; font-size: 11px; line-height: 18px;">
                Inteligência para Crédito, Risco e Cobrança.
              </p>
            </td>
          </tr>

        </table>
        <!-- /CARD -->

      </td>
    </tr>
  </table>
</body>
</html>`;
}

function heading(title: string, subtitle: string) {
  return `
              <h1 style="margin: 0 0 12px 0; padding: 0; text-align: center; color: #1a1a1a; font-size: 26px; line-height: 34px; font-weight: 700;">
                ${title}
              </h1>
              <p style="margin: 0 0 32px 0; text-align: center; color: #737373; font-size: 15px; line-height: 24px;">
                ${subtitle}
              </p>`;
}

function paragraph(html: string, marginBottom = 16) {
  return `
              <p style="margin: 0 0 ${marginBottom}px 0; color: #555555; font-size: 15px; line-height: 25px;">
                ${html}
              </p>`;
}

function greeting(name?: string) {
  const text = name ? `Olá, <strong>${escapeHtml(name)}</strong>.` : "Olá!";
  return `
              <p style="margin: 0 0 16px 0; color: #333333; font-size: 16px; line-height: 25px;">
                ${text}
              </p>`;
}

/** Caixa de destaque com borda lateral na cor primária. */
function calloutBox(label: string, html: string, variant: "primary" | "neutral" = "primary") {
  const style =
    variant === "primary"
      ? `background-color: #f5f7fc; border-left: 4px solid ${PRIMARY_COLOR};`
      : "background-color: #f8f8f8;";

  return `
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="width: 100%; margin: 0 0 30px 0; ${style} border-radius: 6px;">
                <tr>
                  <td style="padding: 16px 18px; color: #555555; font-size: 13px; line-height: 21px;">
                    <strong style="color: #333333;">${label}</strong>
                    ${html}
                  </td>
                </tr>
              </table>`;
}

function finalNote(html: string) {
  return `
              <p style="margin: 0; color: #777777; font-size: 13px; line-height: 22px;">
                ${html}
              </p>`;
}

/** Bloco de credenciais (login + senha temporária) dos e-mails de boas-vindas. */
function credentialsBox(loginLabel: string, login: string, temporaryPassword: string) {
  const label = (text: string) => `
                    <p style="margin: 0 0 6px 0; color: #888888; font-size: 12px; line-height: 18px; font-weight: 700; text-transform: uppercase;">
                      ${escapeHtml(text)}
                    </p>`;

  return `
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="width: 100%; margin: 0 0 28px 0; background-color: #f7f7f8; border: 1px solid #e7e7e7; border-radius: 10px;">
                <tr>
                  <td style="padding: 24px;">
${label(loginLabel)}
                    <p style="margin: 0 0 22px 0; color: #1a1a1a; font-size: 17px; line-height: 24px; font-weight: 700; word-break: break-word;">
                      ${escapeHtml(login)}
                    </p>
${label("Senha temporária")}
                    <p style="margin: 0; color: #1a1a1a; font-size: 20px; line-height: 28px; font-weight: 700; letter-spacing: 2px; word-break: break-word;">
                      ${escapeHtml(temporaryPassword)}
                    </p>
                  </td>
                </tr>
              </table>`;
}

function accessButton(url: string) {
  const safeUrl = escapeHtml(url);
  return `
              <table role="presentation" cellpadding="0" cellspacing="0" border="0" align="center" style="margin: 0 auto 28px auto;">
                <tr>
                  <td align="center" bgcolor="${PRIMARY_COLOR}" style="background-color: ${PRIMARY_COLOR}; border-radius: 8px;">
                    <a href="${safeUrl}" target="_blank" style="display: inline-block; padding: 14px 32px; background-color: ${PRIMARY_COLOR}; color: #ffffff; font-family: Arial, Helvetica, sans-serif; font-size: 15px; line-height: 20px; font-weight: 700; text-decoration: none; border-radius: 8px;">
                      Acessar plataforma
                    </a>
                  </td>
                </tr>
              </table>`;
}

const FIRST_ACCESS_NOTE = calloutBox(
  "Primeiro acesso:",
  "por segurança, altere sua senha temporária após acessar a plataforma pela primeira vez.",
);

const CREDENTIALS_SECURITY_NOTE = calloutBox(
  "Importante:",
  "suas credenciais de acesso são pessoais e intransferíveis. Não compartilhe sua senha com outras pessoas.",
  "neutral",
);

const UNRECOGNIZED_ACCOUNT_NOTE = finalNote(
  "Caso você não reconheça a criação desta conta, entre em contato com o administrador responsável pelo seu acesso.",
);

/** Bloco com o código de 6 dígitos em destaque. */
function codeBox(code: string) {
  return `
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="width: 100%; margin: 0 0 28px 0;">
                <tr>
                  <td align="center" style="padding: 28px 16px; background-color: #f7f7f8; border: 1px solid #e7e7e7; border-radius: 10px;">
                    <div style="color: #1a1a1a; font-size: 36px; line-height: 44px; font-weight: 700; letter-spacing: 10px; white-space: nowrap;">
                      ${escapeHtml(code)}
                    </div>
                  </td>
                </tr>
              </table>`;
}

function expirationNote(minutesLabel: string) {
  return `
              <p style="margin: 0 0 32px 0; text-align: center; color: #777777; font-size: 13px; line-height: 21px;">
                Este código é válido por
                <strong style="color: #333333;">${escapeHtml(minutesLabel)}</strong>.
              </p>`;
}

function formatMinutes(minutes: number) {
  return `${minutes} ${minutes === 1 ? "minuto" : "minutos"}`;
}

/** "Código de Acesso" — 2ª etapa do login do usuário (OTP). */
export function loginOtpCodeTemplate(input: {
  userName: string;
  verificationCode: string;
  expirationMinutes: number;
}): EmailContent {
  const minutesLabel = formatMinutes(input.expirationMinutes);
  const title = "Código de Acesso à Credits";

  const content = `${heading("Confirme seu acesso", "Código de verificação para entrar na Credits")}
${greeting(input.userName)}
${paragraph("Recebemos uma tentativa de login na sua conta da plataforma Credits.")}
${paragraph("Para concluir o acesso, informe o código de verificação abaixo:", 28)}
${codeBox(input.verificationCode)}
${expirationNote(minutesLabel)}
${calloutBox(
  "Importante:",
  "não compartilhe este código com ninguém. A equipe Credits nunca solicita este código por telefone, e-mail ou mensagem.",
)}
${finalNote(
  "Se não foi você quem tentou entrar, ignore este e-mail e altere sua senha o quanto antes.",
)}`;

  return {
    subject: title,
    html: emailShell({
      title,
      preview: `Seu código de acesso à Credits: válido por ${minutesLabel}.`,
      content,
    }),
    text: [
      `Olá, ${input.userName}.`,
      "",
      "Recebemos uma tentativa de login na sua conta da plataforma Credits.",
      `Seu código de verificação: ${input.verificationCode}`,
      `Este código é válido por ${minutesLabel}.`,
      "",
      "Importante: não compartilhe este código com ninguém.",
      "Se não foi você quem tentou entrar, ignore este e-mail e altere sua senha o quanto antes.",
      "",
      TEXT_FOOTER,
    ].join("\n"),
  };
}

/** "Código de Segurança para Redefinição de Senha" — usado por administradores e usuários. */
export function passwordResetCodeTemplate(input: {
  userName: string;
  verificationCode: string;
  expirationMinutes: number;
}): EmailContent {
  const minutesLabel = formatMinutes(input.expirationMinutes);
  const title = "Código de Segurança para Redefinição de Senha";

  const content = `${heading("Redefinição de senha", "Código de segurança para sua conta Credits")}
${greeting(input.userName)}
${paragraph("Recebemos uma solicitação para redefinir a senha da sua conta na plataforma Credits.")}
${paragraph("Utilize o código de segurança abaixo para confirmar sua identidade e continuar com a redefinição:", 28)}
${codeBox(input.verificationCode)}
${expirationNote(minutesLabel)}
${calloutBox(
  "Importante:",
  "não compartilhe este código com outras pessoas. Ele deve ser utilizado exclusivamente para confirmar a redefinição da sua senha.",
)}
${finalNote(
  "Se você não solicitou a redefinição da sua senha, ignore este e-mail. Nenhuma alteração será realizada em sua conta.",
)}`;

  return {
    subject: title,
    html: emailShell({
      title,
      preview: "Seu código de segurança para redefinição de senha na Credits.",
      content,
    }),
    text: [
      `Olá, ${input.userName}.`,
      "",
      "Recebemos uma solicitação para redefinir a senha da sua conta na plataforma Credits.",
      `Seu código de segurança: ${input.verificationCode}`,
      `Este código é válido por ${minutesLabel}.`,
      "",
      "Importante: não compartilhe este código com outras pessoas.",
      "Se você não solicitou a redefinição da sua senha, ignore este e-mail. Nenhuma alteração será realizada em sua conta.",
      "",
      TEXT_FOOTER,
    ].join("\n"),
  };
}

/** "Novo Administrador - Credenciais de Acesso". */
export function adminWelcomeTemplate(input: {
  name: string;
  email: string;
  temporaryPassword: string;
  loginUrl: string;
}): EmailContent {
  const title = "Suas credenciais de acesso à Credits";

  const content = `${heading("Bem-vindo à Credits!", "Sua conta foi criada com sucesso")}
${greeting(input.name)}
${paragraph("Uma conta de acesso à plataforma <strong>Credits</strong> foi criada para você.")}
${paragraph("Utilize o e-mail e a senha temporária abaixo para realizar seu primeiro acesso à plataforma.", 28)}
${credentialsBox("E-mail", input.email, input.temporaryPassword)}
${accessButton(input.loginUrl)}
${FIRST_ACCESS_NOTE}
${CREDENTIALS_SECURITY_NOTE}
${UNRECOGNIZED_ACCOUNT_NOTE}`;

  return {
    subject: title,
    html: emailShell({
      title,
      preview: "Sua conta na plataforma Credits foi criada. Confira suas credenciais de acesso.",
      content,
    }),
    text: [
      input.name ? `Olá, ${input.name}.` : "Olá!",
      "",
      "Uma conta de acesso à plataforma Credits foi criada para você.",
      `E-mail: ${input.email}`,
      `Senha temporária: ${input.temporaryPassword}`,
      `Acesse: ${input.loginUrl}`,
      "",
      "Primeiro acesso: por segurança, altere sua senha temporária após acessar a plataforma pela primeira vez.",
      "Importante: suas credenciais de acesso são pessoais e intransferíveis.",
      "",
      TEXT_FOOTER,
    ].join("\n"),
  };
}

/** "Novo Usuário - Credenciais de Acesso". */
export function userWelcomeTemplate(input: {
  userName: string;
  loginType: string;
  login: string;
  temporaryPassword: string;
  loginUrl: string;
}): EmailContent {
  const title = "Sua conta foi criada na Credits";

  const content = `${heading("Bem-vindo à Credits!", "Sua conta foi criada com sucesso")}
${greeting(input.userName)}
${paragraph("Uma conta de acesso à plataforma <strong>Credits</strong> foi criada para você.")}
${paragraph("Utilize as credenciais abaixo para realizar seu primeiro acesso à plataforma.", 28)}
${credentialsBox(input.loginType, input.login, input.temporaryPassword)}
${accessButton(input.loginUrl)}
${FIRST_ACCESS_NOTE}
${CREDENTIALS_SECURITY_NOTE}
${UNRECOGNIZED_ACCOUNT_NOTE}`;

  return {
    subject: title,
    html: emailShell({
      title,
      preview: "Sua conta na plataforma Credits foi criada com sucesso.",
      content,
    }),
    text: [
      `Olá, ${input.userName}.`,
      "",
      "Uma conta de acesso à plataforma Credits foi criada para você.",
      `${input.loginType}: ${input.login}`,
      `Senha temporária: ${input.temporaryPassword}`,
      `Acesse: ${input.loginUrl}`,
      "",
      "Primeiro acesso: por segurança, altere sua senha temporária após acessar a plataforma pela primeira vez.",
      "Importante: suas credenciais de acesso são pessoais e intransferíveis.",
      "",
      TEXT_FOOTER,
    ].join("\n"),
  };
}
