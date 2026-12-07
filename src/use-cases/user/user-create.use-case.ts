import { AppError } from "@/constants/user";
import { normalizeProductCodes, normalizeUserEnabledInputs } from "@/use-cases/product";
import { findCompanyById } from "@/repositories/company.repository";
import {
  createCompanyUser,
  createUser,
  findCompanyUserByCompanyAndUser,
  findUserByCpf,
  findUserByEmail,
  findUserByPhone,
  updateCompanyUser,
  updateUser,
} from "@/repositories/user.repository";
import { prisma } from "@/repositories/prisma";
import {
  sendUserWelcomeEmail,
  WELCOME_EMAIL_TRANSACTION_TIMEOUT_MS,
} from "@/services/email.service";
import { FriendlyError } from "@/utils";

const normalizeUserRole = (role?: "ADMIN" | "USER" | "OPERATOR") => {
  if (role === "OPERATOR") {
    return "USER" as const;
  }

  return (role ?? "USER") as "ADMIN" | "USER";
};

export const getDuplicateUserErrorMessage = ({
  email,
  phone,
  user,
}: {
  email?: string;
  phone?: string;
  user?: { email?: string | null; phone?: string | null } | null;
}) => {
  const normalizedEmail = email?.trim().toLowerCase() ?? "";
  const normalizedPhone = phone?.trim() ?? "";

  const emailMatches = Boolean(normalizedEmail) && Boolean(user?.email) && user!.email!.trim().toLowerCase() === normalizedEmail;
  const phoneMatches = Boolean(normalizedPhone) && Boolean(user?.phone) && user!.phone!.trim() === normalizedPhone;

  if (emailMatches && phoneMatches) {
    return AppError.USER_EMAIL_AND_PHONE_ALREADY_EXISTS;
  }

  if (emailMatches) {
    return AppError.USER_EMAIL_ALREADY_EXISTS;
  }

  if (phoneMatches) {
    return AppError.USER_PHONE_ALREADY_EXISTS;
  }

  return AppError.USER_ALREADY_EXISTS;
};

/**
 * Valida os produtos escolhidos para o usuário: precisam ser conhecidos e liberados para a empresa.
 */
export async function normalizeUserProducts(value: unknown, companyProducts: string[]) {
  const products = await normalizeProductCodes(value);

  if (!products || products.some((code) => !companyProducts.includes(code))) {
    throw new FriendlyError({
      message: AppError.INVALID_PRODUCTS,
      context: "user.products.validation",
      code: 400,
    });
  }

  return products;
}

export async function userCreateUseCase(
  companyId: string,
  input: { user?: string; name: string; cpf: string; email?: string; phone: string; role?: "ADMIN" | "USER" | "OPERATOR"; status?: "ACTIVE" | "INACTIVE"; products?: string[]; enabledInputs?: Record<string, Record<string, string[]>> },
) {
  const company = await findCompanyById(companyId);
  const normalizedRole = normalizeUserRole(input.role);

  if (!company || company.status === "DELETED") {
    throw new FriendlyError({
      message: AppError.COMPANY_NOT_FOUND,
      context: "user.create.companyNotFound",
      code: 404,
    });
  }

  const products = await normalizeUserProducts(input.products, company.products);
  const enabledInputs = normalizeUserEnabledInputs(
    input.enabledInputs,
    products,
    company.enabledInputs,
  );

  const name = input.name.trim();
  const cpf = input.cpf.trim();
  const normalizedCpf = cpf.replace(/\D/g, "");
  const userCode = input.user?.trim() || "";
  const email = input.email?.trim().toLowerCase() || "";
  const phone = input.phone.trim();
  const password = String(
    Math.floor(10000000 + Math.random() * 90000000),
  );

  if (!name || !cpf || !phone || (Boolean(userCode) === Boolean(email))) {
    throw new FriendlyError({
      message: AppError.INVALID_PAYLOAD,
      context: "user.create.invalidPayload",
      code: 400,
    });
  }

  if (userCode && !/^\d{8}$/.test(userCode)) {
    throw new FriendlyError({
      message: AppError.INVALID_PAYLOAD,
      context: "user.create.invalidUserCode",
      code: 400,
    });
  }

  let user =
    (email ? await findUserByEmail(email) : undefined) ??
    (await findUserByPhone(phone));

  const duplicateUserMessage = getDuplicateUserErrorMessage({ email, phone, user });

  if (user && duplicateUserMessage !== AppError.USER_ALREADY_EXISTS) {
    throw new FriendlyError({
      message: duplicateUserMessage,
      context: "user.create.duplicateIdentity",
      code: 409,
    });
  }

  const existingUser = user;

  // Tudo é gravado numa transação junto com o envio do e-mail de boas-vindas:
  // se o envio falhar, nenhum dado (usuário, senha nova ou vínculo) é gravado.
  return prisma.$transaction(
    async (transaction) => {
      let savedUser = existingUser;

      if (!savedUser) {
        savedUser = await createUser(
          { user: userCode || null, name, cpf, email: email || null, phone, password },
          transaction,
        );
      } else {
        const hasDifferentData =
          name !== savedUser.name ||
          email !== savedUser.email ||
          phone !== savedUser.phone ||
          userCode !== savedUser.user ||
          password !== savedUser.password;

        if (hasDifferentData) {
          savedUser = await updateUser(
            savedUser.id,
            {
              user: userCode,
              name,
              cpf,
              email,
              phone,
              password,
            },
            transaction,
          );
        }
      }

      if (!savedUser) {
        throw new FriendlyError({
          message: AppError.INVALID_PAYLOAD,
          context: "user.create.userUnavailable",
          code: 500,
        });
      }

      // Um usuário recém-criado nesta transação ainda não tem vínculo com empresas.
      const existingRelation = existingUser
        ? await findCompanyUserByCompanyAndUser(companyId, savedUser.id)
        : null;

      if (existingRelation && existingRelation.status === "ACTIVE") {
        throw new FriendlyError({
          message: AppError.USER_ALREADY_EXISTS,
          context: "user.create.alreadyExists",
          code: 409,
        });
      }

      const companyUser = existingRelation
        ? await updateCompanyUser(
            existingRelation.id,
            {
              role: normalizeUserRole(input.role ?? existingRelation.role),
              status: input.status ?? "ACTIVE",
              products,
              enabledInputs,
            },
            transaction,
          )
        : await createCompanyUser(
            companyId,
            savedUser.id,
            {
              role: normalizedRole,
              status: input.status ?? "ACTIVE",
              products,
              enabledInputs,
            },
            transaction,
          );

      if (email) {
        try {
          await sendUserWelcomeEmail({
            email,
            name,
            temporaryPassword: password,
          });
        } catch (error) {
          console.error("Failed to send user welcome email", error);
          throw new FriendlyError({
            message: AppError.WELCOME_EMAIL_FAILED,
            context: "user.create.welcomeEmail",
            code: 502,
          });
        }
      }

      return companyUser;
    },
    { timeout: WELCOME_EMAIL_TRANSACTION_TIMEOUT_MS },
  );
}
