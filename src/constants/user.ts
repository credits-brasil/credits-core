export enum AppError {
  INTERNAL_SERVER_ERROR = "Erro interno do servidor.",
  INVALID_PAYLOAD = "Campos obrigatórios não informados.",
  COMPANY_NOT_FOUND = "Empresa não encontrada.",
  USER_NOT_FOUND = "Usuário não encontrado.",
  INVALID_PRODUCTS = "Selecione ao menos um produto liberado para a empresa.",
  USER_ALREADY_EXISTS = "Já existe um usuário cadastrado com este CPF para esta empresa.",
  USER_EMAIL_ALREADY_EXISTS = "Já existe um usuário cadastrado com este e-mail.",
  USER_PHONE_ALREADY_EXISTS = "Já existe um usuário cadastrado com este celular.",
  USER_EMAIL_AND_PHONE_ALREADY_EXISTS = "Já existe um usuário cadastrado com este e-mail e celular.",
  WELCOME_EMAIL_FAILED = "Não foi possível enviar o e-mail com as credenciais de acesso. O cadastro não foi realizado, tente novamente.",
}

export enum AppMessages {
  CREATE_USER_SUCCESS = "Usuário criado com sucesso.",
  UPDATE_USER_SUCCESS = "Usuário atualizado com sucesso.",
  DELETE_USER_SUCCESS = "Usuário removido com sucesso.",
  LIST_USER_SUCCESS = "Usuários encontrados com sucesso.",
}
