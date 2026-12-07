import { FastifyReply, FastifyRequest } from "fastify";

import { AppError, AppMessages } from "@/constants/auth";
import { authUserLoginUseCase } from "@/use-cases/auth-user";
import { FriendlyError } from "@/utils";

/**
 * 1ª etapa do login: valida e-mail e senha e envia o código OTP por e-mail.
 * A sessão só é criada em /api/auth/user/login/verify-otp.
 */
export const authUserLoginController = async (
  request: FastifyRequest<{
    Body: { email: string; password: string };
  }>,
  reply: FastifyReply,
) => {
  const { email, password } = request.body ?? {};

  try {
    const challenge = await authUserLoginUseCase(email, password);

    return reply.code(200).send({
      statusCode: 200,
      message: AppMessages.LOGIN_OTP_SENT,
      ...challenge,
    });
  } catch (error: unknown) {
    if (error instanceof FriendlyError) {
      return reply.code(error.code).send({
        statusCode: error.code,
        message: error.message,
      });
    }

    console.error("authUserLoginController error:", error);
    return reply.code(500).send({
      statusCode: 500,
      message: AppError.INTERNAL_SERVER_ERROR,
    });
  }
};
