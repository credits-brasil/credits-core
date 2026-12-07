import { Resend } from "resend";

import {
  adminWelcomeTemplate,
  EmailContent,
  loginOtpCodeTemplate,
  passwordResetCodeTemplate,
  userWelcomeTemplate,
} from "./email-templates";

interface PasswordResetCodeInput {
  email: string;
  userName: string;
  verificationCode: string;
  expirationMinutes: number;
}

interface AdminWelcomeEmailInput {
  email: string;
  name?: string;
  temporaryPassword: string;
  loginUrl?: string;
}

interface UserWelcomeEmailInput {
  email: string;
  name: string;
  temporaryPassword: string;
  loginUrl?: string;
}

/**
 * Tempo máximo das transações que gravam o cadastro e enviam o e-mail de boas-vindas
 * (o padrão do Prisma, 5s, é curto para uma chamada externa ao Resend).
 */
export const WELCOME_EMAIL_TRANSACTION_TIMEOUT_MS = 20_000;

let resendClient: Resend | null = null;

function getResendConfig() {
  const apiKey = process.env.RESEND_API_KEY;
  const fromEmail = process.env.RESEND_FROM_EMAIL;

  if (!apiKey || !fromEmail) {
    throw new Error("Resend não está configurado.");
  }

  if (!resendClient) {
    resendClient = new Resend(apiKey);
  }

  return { resend: resendClient, fromEmail };
}

async function sendEmail(to: string, content: EmailContent) {
  const { resend, fromEmail } = getResendConfig();

  const { error } = await resend.emails.send({
    from: fromEmail,
    to,
    subject: content.subject,
    html: content.html,
    text: content.text,
  });

  // O SDK do Resend não lança exceção: retorna { data, error }.
  if (error) {
    throw new Error(`Falha ao enviar e-mail via Resend: ${error.message}`);
  }
}

export async function sendLoginOtpCode(input: PasswordResetCodeInput) {
  await sendEmail(
    input.email,
    loginOtpCodeTemplate({
      userName: input.userName,
      verificationCode: input.verificationCode,
      expirationMinutes: input.expirationMinutes,
    }),
  );
}

export async function sendPasswordResetCode(input: PasswordResetCodeInput) {
  await sendEmail(
    input.email,
    passwordResetCodeTemplate({
      userName: input.userName,
      verificationCode: input.verificationCode,
      expirationMinutes: input.expirationMinutes,
    }),
  );
}

export async function sendAdminWelcomeEmail(input: AdminWelcomeEmailInput) {
  const loginUrl =
    input.loginUrl ||
    `${process.env.FRONTEND_URL || "https://controle-sistema.creditsbrasil.com.br".replace(/\/$/, "")}/`;

  await sendEmail(
    input.email,
    adminWelcomeTemplate({
      name: input.name || "",
      email: input.email,
      temporaryPassword: input.temporaryPassword,
      loginUrl,
    }),
  );
}

export async function sendUserWelcomeEmail(input: UserWelcomeEmailInput) {
  const loginUrl =
    input.loginUrl ||
    `${process.env.FRONTEND_URL || "https://sistema.creditsbrasil.com.br"}`.replace(/\/$/, "");

  await sendEmail(
    input.email,
    userWelcomeTemplate({
      userName: input.name,
      loginType: "E-mail",
      login: input.email,
      temporaryPassword: input.temporaryPassword,
      loginUrl,
    }),
  );
}
