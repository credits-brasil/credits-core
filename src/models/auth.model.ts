export interface AuthRegisterBody {
  name: string;
  email: string;
  password: string;
}

export interface AuthLoginBody {
  email: string;
  password: string;
}

export interface AuthLoginOtpVerifyBody {
  challengeToken: string;
  code: string;
}

export interface AuthLoginOtpResendBody {
  challengeToken: string;
}

export interface AuthForgotPasswordBody {
  email: string;
}

export interface AuthVerifyResetCodeBody {
  email: string;
  code: string;
}

export interface AuthResetUserPasswordBody {
  email: string;
  resetToken: string;
  newPassword: string;
}

export interface AuthResetPasswordBody {
  email: string;
  token: string;
  newPassword: string;
}

export interface AuthFirstAccessPasswordBody {
  email: string;
  currentPassword: string;
  newPassword: string;
}

export interface AuthAcceptTermsBody {
  email: string;
}