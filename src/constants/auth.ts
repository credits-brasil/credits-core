export enum AppError {
  INTERNAL_SERVER_ERROR = "Erro interno do servidor.",
  ADMIN_ALREADY_EXISTS = "Já existe um usuário cadastrado com este e-mail.",
  ADMIN_NOT_FOUND = "Usuário não encontrado.",
  USER_NOT_FOUND = "Usuário não encontrado.",
  INVALID_CREDENTIALS = "E-mail ou senha inválidos.",
  RESET_TOKEN_INVALID = "Token de redefinição inválido ou expirado.",
  RESET_TOKEN_EXPIRED = "O código expirou. Solicite um novo código.",
  LOGIN_OTP_INVALID = "Código inválido. Confira os 6 dígitos e tente novamente.",
  LOGIN_OTP_EXPIRED = "O código expirou. Solicite um novo código.",
  LOGIN_OTP_SESSION_EXPIRED = "Sua tentativa de login expirou. Faça login novamente.",
  LOGIN_OTP_TOO_MANY_ATTEMPTS = "Muitas tentativas inválidas. Faça login novamente.",
  LOGIN_OTP_RESEND_TOO_SOON = "Aguarde alguns segundos antes de solicitar um novo código.",
  LOGIN_OTP_RESEND_LIMIT = "Limite de reenvios atingido. Faça login novamente.",
  LOGIN_OTP_EMAIL_FAILED = "Não foi possível enviar o código de acesso para o seu e-mail. Tente novamente.",
  INVALID_PAYLOAD = "Campos obrigatórios não informados.",
}

export enum AppMessages {
  ADMIN_CREATED_SUCCESS = "Usuário criado com sucesso.",
  LOGIN_SUCCESS = "Login realizado com sucesso.",
  LOGIN_OTP_SENT = "Enviamos um código de acesso para o seu e-mail.",
  PASSWORD_RESET_TOKEN_SUCCESS = "Token de redefinição gerado com sucesso.",
  PASSWORD_RESET_SUCCESS = "Senha redefinida com sucesso.",
  FIRST_ACCESS_PASSWORD_SUCCESS = "Senha inicial atualizada com sucesso.",
  TERMS_ACCEPTED_SUCCESS = "Termos de uso aceitos com sucesso.",
}