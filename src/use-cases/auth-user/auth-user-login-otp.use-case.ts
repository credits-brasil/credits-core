import { createHash, randomInt, randomUUID, timingSafeEqual } from "node:crypto";

import { AppError } from "@/constants/auth";
import { prisma } from "@/repositories/prisma";
import { findUserById } from "@/repositories/user.repository";
import { sendLoginOtpCode } from "@/services/email.service";
import { FriendlyError } from "@/utils";

/** Validade do código enviado por e-mail. */
export const LOGIN_OTP_EXPIRATION_MINUTES = 5;
/** Tentativas erradas permitidas antes de invalidar a tentativa de login. */
const LOGIN_OTP_MAX_ATTEMPTS = 5;
/** Intervalo mínimo entre reenvios do código. */
export const LOGIN_OTP_RESEND_COOLDOWN_SECONDS = 30;
/** Máximo de códigos enviados ao mesmo usuário dentro da janela abaixo (contando o primeiro). */
const LOGIN_OTP_MAX_SENDS = 5;
const LOGIN_OTP_SENDS_WINDOW_MINUTES = 30;
/** Depois disso a tentativa de login some e é preciso informar a senha de novo. */
const LOGIN_OTP_CHALLENGE_LIFETIME_MINUTES = 30;
/** Os códigos de OTP ficam na mesma tabela dos códigos de redefinição de senha. */
const LOGIN_OTP_PURPOSE = "LOGIN_OTP" as const;

export interface LoginOtpChallenge {
  otpRequired: true;
  challengeToken: string;
  email: string;
  expiresInSeconds: number;
  resendCooldownSeconds: number;
}

type LoginOtpUser = { id: string; name: string; email: string };

function generateCode() {
  return randomInt(0, 1_000_000).toString().padStart(6, "0");
}

/** O código nunca é salvo em texto puro: guardamos o hash ligado à tentativa de login. */
function hashCode(challengeToken: string, code: string) {
  return createHash("sha256").update(`${challengeToken}:${code}`).digest("hex");
}

function codeMatches(challengeToken: string, code: string, storedHash: string) {
  const expected = Buffer.from(storedHash, "hex");
  const actual = Buffer.from(hashCode(challengeToken, code), "hex");
  return expected.length === actual.length && timingSafeEqual(expected, actual);
}

/** "matheus.santos@dominio.com" → "ma***@dominio.com" */
export function maskEmail(email: string) {
  const [local, domain] = email.split("@");
  if (!local || !domain) return email;
  return `${local.slice(0, 2)}***@${domain}`;
}

/**
 * Cria um registro novo (código e token próprios), invalida os anteriores do usuário
 * e envia o código por e-mail. Se o e-mail falhar, nada fica gravado.
 * Usado tanto no primeiro envio quanto nos reenvios.
 */
async function issueLoginOtp(user: LoginOtpUser, context: string): Promise<LoginOtpChallenge> {
  const challengeToken = randomUUID();
  const code = generateCode();

  await prisma.$transaction(
    async (transaction) => {
      // Só o código mais recente vale.
      await transaction.verificationCode.updateMany({
        where: { userId: user.id, usedAt: null, purpose: LOGIN_OTP_PURPOSE },
        data: { usedAt: new Date() },
      });

      await transaction.verificationCode.create({
        data: {
          purpose: LOGIN_OTP_PURPOSE,
          target: "USER",
          userId: user.id,
          token: challengeToken,
          code: hashCode(challengeToken, code),
          expiresAt: new Date(Date.now() + 1000 * 60 * LOGIN_OTP_EXPIRATION_MINUTES),
        },
      });

      try {
        await sendLoginOtpCode({
          email: user.email,
          userName: user.name,
          verificationCode: code,
          expirationMinutes: LOGIN_OTP_EXPIRATION_MINUTES,
        });
      } catch (error) {
        console.error("Failed to send login OTP email", error);
        throw new FriendlyError({
          message: AppError.LOGIN_OTP_EMAIL_FAILED,
          context,
          code: 502,
        });
      }
    },
    { timeout: 20_000 },
  );

  return {
    otpRequired: true,
    challengeToken,
    email: maskEmail(user.email),
    expiresInSeconds: LOGIN_OTP_EXPIRATION_MINUTES * 60,
    resendCooldownSeconds: LOGIN_OTP_RESEND_COOLDOWN_SECONDS,
  };
}

/** Chamado depois que e-mail e senha foram validados. */
export async function startUserLoginOtp(user: LoginOtpUser): Promise<LoginOtpChallenge> {
  return issueLoginOtp(user, "auth.user.loginOtp.sendEmail");
}

async function findActiveChallenge(challengeToken: string, context: string) {
  const normalizedToken = typeof challengeToken === "string" ? challengeToken.trim() : "";

  const record = normalizedToken
    ? await prisma.verificationCode.findUnique({ where: { token: normalizedToken } })
    : null;

  const challengeExpired =
    record &&
    record.createdAt.getTime() + 1000 * 60 * LOGIN_OTP_CHALLENGE_LIFETIME_MINUTES < Date.now();

  if (!record || record.purpose !== LOGIN_OTP_PURPOSE || !record.userId || record.usedAt || challengeExpired) {
    throw new FriendlyError({
      message: AppError.LOGIN_OTP_SESSION_EXPIRED,
      context,
      code: 410,
    });
  }

  return { ...record, userId: record.userId, challengeToken: normalizedToken };
}

/** Valida o código. Retorna o id do usuário quando o login pode ser concluído. */
export async function verifyUserLoginOtp(challengeToken: string, code: string) {
  const record = await findActiveChallenge(challengeToken, "auth.user.loginOtp.verify.challenge");
  const normalizedCode = typeof code === "string" ? code.trim() : "";

  if (record.expiresAt.getTime() < Date.now()) {
    throw new FriendlyError({
      message: AppError.LOGIN_OTP_EXPIRED,
      context: "auth.user.loginOtp.verify.expired",
      code: 400,
    });
  }

  if (!/^\d{6}$/.test(normalizedCode) || !codeMatches(record.challengeToken, normalizedCode, record.code)) {
    const attempts = record.attempts + 1;
    const blocked = attempts >= LOGIN_OTP_MAX_ATTEMPTS;

    await prisma.verificationCode.update({
      where: { id: record.id },
      data: { attempts, ...(blocked ? { usedAt: new Date() } : {}) },
    });

    throw new FriendlyError({
      message: blocked ? AppError.LOGIN_OTP_TOO_MANY_ATTEMPTS : AppError.LOGIN_OTP_INVALID,
      context: "auth.user.loginOtp.verify.invalid",
      code: blocked ? 410 : 400,
    });
  }

  // Consome o código de forma atômica: dois envios simultâneos não geram duas sessões.
  const consumed = await prisma.verificationCode.updateMany({
    where: { id: record.id, usedAt: null },
    data: { usedAt: new Date() },
  });

  if (consumed.count !== 1) {
    throw new FriendlyError({
      message: AppError.LOGIN_OTP_SESSION_EXPIRED,
      context: "auth.user.loginOtp.verify.alreadyUsed",
      code: 410,
    });
  }

  return record.userId;
}

/**
 * Reenvio: gera um registro novo (novo código e novo challengeToken).
 * O front precisa passar a usar o challengeToken devolvido aqui.
 */
export async function resendUserLoginOtp(challengeToken: string) {
  const record = await findActiveChallenge(challengeToken, "auth.user.loginOtp.resend.challenge");

  const secondsSinceLastSend = (Date.now() - record.createdAt.getTime()) / 1000;
  if (secondsSinceLastSend < LOGIN_OTP_RESEND_COOLDOWN_SECONDS) {
    throw new FriendlyError({
      message: AppError.LOGIN_OTP_RESEND_TOO_SOON,
      context: "auth.user.loginOtp.resend.cooldown",
      code: 429,
    });
  }

  const recentSends = await prisma.verificationCode.count({
    where: {
      userId: record.userId,
      purpose: LOGIN_OTP_PURPOSE,
      createdAt: { gt: new Date(Date.now() - 1000 * 60 * LOGIN_OTP_SENDS_WINDOW_MINUTES) },
    },
  });

  if (recentSends >= LOGIN_OTP_MAX_SENDS) {
    throw new FriendlyError({
      message: AppError.LOGIN_OTP_RESEND_LIMIT,
      context: "auth.user.loginOtp.resend.limit",
      code: 410,
    });
  }

  const user = await findUserById(record.userId);

  if (!user?.email) {
    throw new FriendlyError({
      message: AppError.LOGIN_OTP_SESSION_EXPIRED,
      context: "auth.user.loginOtp.resend.user",
      code: 410,
    });
  }

  return issueLoginOtp(
    { id: user.id, name: user.name, email: user.email },
    "auth.user.loginOtp.resend.sendEmail",
  );
}
