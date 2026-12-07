import { randomInt, randomUUID } from "node:crypto";

import { AppError } from "@/constants/auth";
import { findUserByEmail } from "@/repositories/user.repository";
import { prisma } from "@/repositories/prisma";
import { sendPasswordResetCode } from "@/services/email.service";
import { FriendlyError, hashPassword } from "@/utils";

const RESET_CODE_EXPIRATION_MINUTES = 2;
const RESET_TOKEN_EXPIRATION_MINUTES = 10;

export async function authUserForgotPasswordUseCase(email: string) {
  const normalizedEmail = typeof email === "string" ? email.trim().toLowerCase() : "";

  if (!normalizedEmail) {
    throw new FriendlyError({
      message: AppError.INVALID_PAYLOAD,
      context: "auth.user.forgotPassword.validation",
      code: 400,
    });
  }

  const user = await findUserByEmail(normalizedEmail);

  if (!user) {
    throw new FriendlyError({
      message: AppError.USER_NOT_FOUND,
      context: "auth.user.forgotPassword.notFound",
      code: 404,
    });
  }

  const token = randomInt(0, 1_000_000).toString().padStart(6, "0");
  const expiresAt = Date.now() + 1000 * 60 * RESET_CODE_EXPIRATION_MINUTES;

  await sendPasswordResetCode({
    email: user.email ?? normalizedEmail,
    userName: user.name,
    verificationCode: token,
    expirationMinutes: RESET_CODE_EXPIRATION_MINUTES,
  });

  await prisma.verificationCode.updateMany({
    where: { userId: user.id, usedAt: null, purpose: "PASSWORD_RESET", target: "USER" },
    data: { usedAt: new Date() },
  });

  await prisma.verificationCode.create({
    data: {
      userId: user.id,
      adminId: null,
      purpose: "PASSWORD_RESET", target: "USER",
      code: token,
      token: null,
      expiresAt: new Date(expiresAt),
      tokenExpiresAt: null,
      attempts: 0,
      usedAt: null,
    },
  });

  return {
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
    },
  };
}

export async function verifyUserPasswordResetCode(email: string, code: string) {
  const normalizedEmail = typeof email === "string" ? email.trim().toLowerCase() : "";
  const normalizedCode = typeof code === "string" ? code.trim() : "";
  const user = await findUserByEmail(normalizedEmail);
  const record = user
    ? await prisma.verificationCode.findFirst({
        where: { userId: user.id, usedAt: null, purpose: "PASSWORD_RESET", target: "USER" },
        orderBy: { createdAt: "desc" },
      })
    : null;

  if (record?.expiresAt && record.expiresAt.getTime() < Date.now()) {
    await prisma.verificationCode.update({
      where: { id: record.id },
      data: { usedAt: new Date() },
    });

    throw new FriendlyError({
      message: AppError.RESET_TOKEN_EXPIRED,
      context: "auth.user.verifyResetCode.expiredCode",
      code: 410,
    });
  }

  if (
    !record ||
    !/^\d{6}$/.test(normalizedCode) ||
    record.code !== normalizedCode
  ) {
    throw new FriendlyError({
      message: AppError.RESET_TOKEN_INVALID,
      context: "auth.user.verifyResetCode.invalidCode",
      code: 400,
    });
  }

  const resetToken = randomUUID();
  const tokenExpiresAt = new Date(
    Date.now() + 1000 * 60 * RESET_TOKEN_EXPIRATION_MINUTES,
  );

  await prisma.verificationCode.update({
    where: { id: record.id },
    data: { token: resetToken, tokenExpiresAt, attempts: 0 },
  });

  return { valid: true, resetToken };
}

export async function resetUserPassword(
  email: string,
  resetToken: string,
  newPassword: string,
) {
  const normalizedEmail = typeof email === "string" ? email.trim().toLowerCase() : "";
  const normalizedResetToken = typeof resetToken === "string" ? resetToken.trim() : "";
  const normalizedPassword = typeof newPassword === "string" ? newPassword : "";
  const user = await findUserByEmail(normalizedEmail);

  if (!user || normalizedPassword.length < 8) {
    throw new FriendlyError({
      message: AppError.INVALID_PAYLOAD,
      context: "auth.user.resetPassword.validation",
      code: 400,
    });
  }

  const record = await prisma.verificationCode.findFirst({
    where: {
      userId: user.id,
      usedAt: null,
      purpose: "PASSWORD_RESET", target: "USER",
      token: normalizedResetToken,
    },
    orderBy: { createdAt: "desc" },
  });

  if (
    record &&
    (!record.tokenExpiresAt ||
      record.tokenExpiresAt.getTime() < Date.now())
  ) {
    await prisma.verificationCode.update({
      where: { id: record.id },
      data: { usedAt: new Date() },
    });

    throw new FriendlyError({
      message: AppError.RESET_TOKEN_EXPIRED,
      context: "auth.user.resetPassword.expiredCode",
      code: 410,
    });
  }

  if (!record || !normalizedResetToken) {
    throw new FriendlyError({
      message: AppError.RESET_TOKEN_INVALID,
      context: "auth.user.resetPassword.invalidCode",
      code: 400,
    });
  }

  await prisma.$transaction(async (transaction) => {
    const consumed = await transaction.verificationCode.updateMany({
      where: { id: record.id, usedAt: null },
      data: { usedAt: new Date() },
    });

    if (consumed.count !== 1) {
      throw new FriendlyError({
        message: AppError.RESET_TOKEN_INVALID,
        context: "auth.user.resetPassword.alreadyUsed",
        code: 400,
      });
    }

    await transaction.user.update({
      where: { id: user.id },
      data: {
        password: hashPassword(normalizedPassword),
        ...(user.email ? { user: null } : {}),
      },
    });
  });

  return { success: true };
}
