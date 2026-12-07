import { timingSafeEqual, scryptSync } from "node:crypto";

import { AppError } from "@/constants/auth";
import { LoginUserAuthInput } from "@/interfaces/auth";
import { findUserByEmail, findUserById } from "@/repositories/user.repository";
import { listCompaniesByUser } from "@/repositories/company.repository";
import { FriendlyError } from "@/utils";
import { issueSession } from "@/services/session.service";

import { startUserLoginOtp, verifyUserLoginOtp } from "./auth-user-login-otp.use-case";

function verifyPassword(password: string, storedHash: string) {
  const [salt, hash, extra] = storedHash.split(":");
  if (!salt || !hash || extra !== undefined || !/^[a-f0-9]{128}$/i.test(hash)) {
    return false;
  }
  const expected = Buffer.from(hash, "hex");
  const actual = scryptSync(password, salt, 64);
  return timingSafeEqual(expected, actual);
}

function toAuthUser(user: {
  id: string;
  name: string;
  cpf: string;
  email?: string | null;
  phone?: string | null;
  acceptedTerms?: boolean | null;
  createdAt: Date | string;
  updatedAt: Date | string;
}) {
  return {
    id: user.id,
    name: user.name,
    cpf: user.cpf,
    email: user.email ?? "",
    phone: user.phone ?? "",
    acceptedTerms: !!user.acceptedTerms,
    createdAt: new Date(user.createdAt).toISOString(),
    updatedAt: new Date(user.updatedAt).toISOString(),
  };
}

async function createSession(user: {
  id: string;
  name: string;
  cpf: string;
  email?: string | null;
  phone?: string | null;
  acceptedTerms?: boolean | null;
  createdAt: Date | string;
  updatedAt: Date | string;
}) {
  const companies = await listCompaniesByUser(user.id);

  const tokens = await issueSession({ kind: "USER", userId: user.id });

  return {
    ...tokens,
    user: {
      ...toAuthUser(user),
      companies: companies.map((company) => ({
        id: company.id,
        name: company.name,
        cnpj: company.cnpj,
        role: company.role,
        companyStatus: company.companyStatus,
        // Usados pela plataforma para montar o menu, esconder insumos e marcar degustações.
        // O backend continua validando tudo em cada consulta.
        products: company.products,
        enabledInputs: company.enabledInputs,
        productTrials: company.productTrials,
      })),
    },
  };
}

export async function authUserLoginUseCase(email: string, password: string) {
  const normalizedEmail = typeof email === "string" ? email.trim().toLowerCase() : "";
  const normalizedPassword = typeof password === "string" ? password : "";

  if (!normalizedEmail || !normalizedPassword) {
    throw new FriendlyError({
      message: AppError.INVALID_PAYLOAD,
      context: "auth.user.login.validation",
      code: 400,
    });
  }

  const user = await findUserByEmail(normalizedEmail);

  if (!user || !verifyPassword(normalizedPassword, user.password)) {
    throw new FriendlyError({
      message: AppError.INVALID_CREDENTIALS,
      context: "auth.user.login.credentials",
      code: 401,
    });
  }

  if (user.firstAccess) {
    throw new FriendlyError({
      message: "Primeiro acesso: altere sua senha para continuar.",
      context: "auth.user.login.firstAccess",
      code: 403,
    });
  }

  // 1ª etapa concluída (e-mail e senha). A sessão só é criada depois que o
  // código enviado por e-mail for validado em authUserVerifyLoginOtpUseCase.
  return startUserLoginOtp({
    id: user.id,
    name: user.name,
    email: user.email ?? normalizedEmail,
  });
}

/** 2ª etapa do login: valida o código OTP e cria a sessão. */
export async function authUserVerifyLoginOtpUseCase(challengeToken: string, code: string) {
  const userId = await verifyUserLoginOtp(challengeToken, code);
  const user = await findUserById(userId);

  if (!user) {
    throw new FriendlyError({
      message: AppError.LOGIN_OTP_SESSION_EXPIRED,
      context: "auth.user.loginOtp.verify.userNotFound",
      code: 410,
    });
  }

  return createSession(user);
}

export async function loginAuthUser(input: LoginUserAuthInput) {
  return authUserLoginUseCase(input.email, input.password);
}
