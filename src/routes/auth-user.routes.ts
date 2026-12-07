import { FastifyInstance } from "fastify";

import {
  authUserAcceptTermsController,
  authUserFirstAccessPasswordController,
  authUserForgotPasswordController,
  authUserLoginController,
  authUserRefreshController,
  authUserResendLoginOtpController,
  authUserResetPasswordController,
  authUserVerifyLoginOtpController,
  authUserVerifyResetCodeController,
} from "@/controllers/auth-user";
import {
  AuthAcceptTermsBody,
  AuthFirstAccessPasswordBody,
  AuthForgotPasswordBody,
  AuthLoginBody,
  AuthResetUserPasswordBody,
  AuthLoginOtpResendBody,
  AuthLoginOtpVerifyBody,
  AuthVerifyResetCodeBody,
} from "@/models/auth.model";

export async function authUserRoutes(server: FastifyInstance) {
  server.post<{
    Body: AuthLoginBody;
  }>("/api/auth/user/login", authUserLoginController);

  server.post<{ Body: AuthLoginOtpVerifyBody }>(
    "/api/auth/user/login/verify-otp",
    authUserVerifyLoginOtpController,
  );

  server.post<{ Body: AuthLoginOtpResendBody }>(
    "/api/auth/user/login/resend-otp",
    authUserResendLoginOtpController,
  );

  server.post<{ Body: { refreshToken: string } }>(
    "/api/auth/user/refresh", authUserRefreshController,
  );

  server.post<{
    Body: AuthForgotPasswordBody;
  }>("/api/auth/user/forgot-password", authUserForgotPasswordController);

  server.post<{
    Body: AuthVerifyResetCodeBody;
  }>("/api/auth/user/verify-reset-code", authUserVerifyResetCodeController);

  server.post<{
    Body: AuthResetUserPasswordBody;
  }>("/api/auth/user/reset-password", authUserResetPasswordController);

  server.post<{ Body: AuthFirstAccessPasswordBody }>(
    "/api/auth/user/first-access/change-password",
    authUserFirstAccessPasswordController,
  );

  server.post<{ Body: AuthAcceptTermsBody }>(
    "/api/auth/user/accept-terms",
    authUserAcceptTermsController,
  );
}
