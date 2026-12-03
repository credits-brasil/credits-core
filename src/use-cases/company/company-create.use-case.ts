import { AppError } from "@/constants/company";
import { CreateCompanyInput } from "@/interfaces/company";
import {
  createCompany,
  findCompanyByCnpj,
} from "@/repositories/company.repository";
import { FriendlyError } from "@/utils";
import { encryptCompanyPassword } from "@/utils/kms";

export async function companyCreateUseCase(input: CreateCompanyInput) {
  const cnpj = input.cnpj?.trim();
  const name = input.name?.trim();
  const operator_SPC = input.operator_SPC?.trim();
  const operator_SPC_password = input.operator_SPC_password?.trim();

  if (!cnpj || !name || !operator_SPC || !operator_SPC_password) {
    throw new FriendlyError({
      message: AppError.INVALID_PAYLOAD,
      context: "company.create.validation",
      code: 400,
    });
  }

  const existingCompany = await findCompanyByCnpj(cnpj);

  if (existingCompany) {
    throw new FriendlyError({
      message: AppError.COMPANY_ALREADY_EXISTS,
      context: "company.create.exists",
      code: 409,
    });
  }

  // O operator_SPC é o EncryptionContext do KMS, então a senha já pode ser
  // criptografada antes de criar a empresa (um único insert).
  const encryptedPassword = await encryptCompanyPassword(
    operator_SPC,
    operator_SPC_password,
  );

  return createCompany({
    ...input,
    cnpj,
    name,
    operator_SPC,
    operator_SPC_password: encryptedPassword,
  });
}
