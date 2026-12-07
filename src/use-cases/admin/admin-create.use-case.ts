import { AppError } from "@/constants/admin";
import { CreateAdminInput } from "@/interfaces/admin";
import { FriendlyError, hashPassword } from "@/utils";
import {
  createAdmin,
  findAdminByEmailOrCpf,
} from "@/repositories/admin.repository";
import { prisma } from "@/repositories/prisma";
import {
  sendAdminWelcomeEmail,
  WELCOME_EMAIL_TRANSACTION_TIMEOUT_MS,
} from "@/services/email.service";

export async function adminCreateUseCase(input: CreateAdminInput) {
  const name = input.name?.trim();
  const cpf = input.cpf?.trim();
  const email = input.email?.trim().toLowerCase();
  const password = String(
    Math.floor(10000000 + Math.random() * 90000000),
  );

  if (!name || !cpf || !email) {
    throw new FriendlyError({
      message: AppError.INVALID_PAYLOAD,
      context: "admin.create.validation",
      code: 400,
    });
  }

  const existingAdmin = await findAdminByEmailOrCpf(email, cpf);

  if (existingAdmin) {
    throw new FriendlyError({
      message: AppError.ADMIN_ALREADY_EXISTS,
      context: "admin.create.exists",
      code: 409,
    });
  }

  // O e-mail é enviado dentro da transação: se o envio falhar, o admin não é gravado.
  return prisma.$transaction(
    async (transaction) => {
      const admin = await createAdmin(
        {
          name,
          cpf,
          email,
          password: hashPassword(password),
          firstAccess: true,
        },
        transaction,
      );

      try {
        await sendAdminWelcomeEmail({
          email: admin.email,
          name: admin.name,
          temporaryPassword: password,
          loginUrl: process.env.FRONTEND_URL || "https://controle-sistema.creditsbrasil.com.br",
        });
      } catch (error) {
        console.error("Failed to send admin welcome email", error);
        throw new FriendlyError({
          message: AppError.WELCOME_EMAIL_FAILED,
          context: "admin.create.welcomeEmail",
          code: 502,
        });
      }

      return admin;
    },
    { timeout: WELCOME_EMAIL_TRANSACTION_TIMEOUT_MS },
  );
}
