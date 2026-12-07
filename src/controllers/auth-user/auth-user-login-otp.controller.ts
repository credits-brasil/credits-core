import { FastifyReply, FastifyRequest } from "fastify";

import { AppError, AppMessages } from "@/constants/auth";
import { AuthLoginOtpResendBody, AuthLoginOtpVerifyBody } from "@/models/auth.model";
import { authUserVerifyLoginOtpUseCase, resendUserLoginOtp } from "@/use-cases/auth-user";
import { FriendlyError } from "@/utils";
import { logPlatformAction } from "@/utils/platform-log";

function sendError(reply: FastifyReply, error: unknown) {
  if (error instanceof FriendlyError) {
    return reply.code(error.code).send({
      statusCode: error.code,
      message: error.message,
    });
  }

  console.error("authUserLoginOtp error:", error);
  return reply.code(500).send({
    statusCode: 500,
    message: AppError.INTERNAL_SERVER_ERROR,
  });
}

/** 2ª etapa do login: valida o código OTP e devolve a sessão. */
export const authUserVerifyLoginOtpController = async (
  request: FastifyRequest<{ Body: AuthLoginOtpVerifyBody }>,
  reply: FastifyReply,
) => {
  const { challengeToken, code } = request.body ?? {};

  try {
    const session = await authUserVerifyLoginOtpUseCase(challengeToken, code);

    await logPlatformAction(request, {
      action: "USER_LOGIN",
      entity: "AUTH",
      previousState: null,
      newState: {
        email: session.user.email,
        loginAt: new Date().toISOString(),
      },
      metadata: {
        loginType: "USER",
        secondFactor: "EMAIL_OTP",
      },
    });

    return reply.code(200).send({
      statusCode: 200,
      message: AppMessages.LOGIN_SUCCESS,
      session,
    });
  } catch (error: unknown) {
    return sendError(reply, error);
  }
};

/** Reenvia um novo código para a mesma tentativa de login. */
export const authUserResendLoginOtpController = async (
  request: FastifyRequest<{ Body: AuthLoginOtpResendBody }>,
  reply: FastifyReply,
) => {
  const { challengeToken } = request.body ?? {};

  try {
    const result = await resendUserLoginOtp(challengeToken);

    return reply.code(200).send({
      statusCode: 200,
      message: AppMessages.LOGIN_OTP_SENT,
      ...result,
    });
  } catch (error: unknown) {
    return sendError(reply, error);
  }
};
