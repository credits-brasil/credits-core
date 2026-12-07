import { AppError } from "@/constants/company";
import { normalizeCompanyEnabledInputs, normalizeProductCodes } from "@/use-cases/product";
import { UpdateCompanyInput } from "@/interfaces/company";
import {
  findCompanyById,
  updateCompany,
} from "@/repositories/company.repository";
import { FriendlyError } from "@/utils";
import { normalizeProductTrials } from "@/utils/product-trials";
import { decryptCompanyPassword, encryptCompanyPassword } from "@/utils/kms";

export async function companyUpdateUseCase(
  id: string,
  input: UpdateCompanyInput,
) {
  const company = await findCompanyById(id);

  if (!company || company.status === "DELETED") {
    throw new FriendlyError({
      message: AppError.COMPANY_NOT_FOUND,
      context: "company.update.notFound",
      code: 404,
    });
  }

  const nextInput = { ...input };

  if (input.products !== undefined) {
    const products = await normalizeProductCodes(input.products);

    if (!products) {
      throw new FriendlyError({
        message: AppError.INVALID_PRODUCTS,
        context: "company.update.products",
        code: 400,
      });
    }

    nextInput.products = products;
  }

  // Recalcula sempre que produtos ou insumos mudam: produto recém-liberado sem lista recebe todos os insumos.
  if (input.enabledInputs !== undefined || input.products !== undefined) {
    nextInput.enabledInputs = await normalizeCompanyEnabledInputs(
      input.enabledInputs ?? company.enabledInputs,
      nextInput.products ?? company.products,
    );
  }

  // Degustação só vale para produtos da empresa: produto removido perde a degustação.
  if (input.productTrials !== undefined || input.products !== undefined) {
    nextInput.productTrials = normalizeProductTrials(
      input.productTrials ?? company.productTrials,
      nextInput.products ?? company.products,
    );
  }

  const nextOperator = input.operator_SPC?.trim() || company.operator_SPC || "";
  const newPassword = input.operator_SPC_password?.trim();

  if (input.operator_SPC !== undefined) {
    nextInput.operator_SPC = nextOperator;
  }

  if (newPassword) {
    if (!nextOperator) {
      throw new FriendlyError({
        message: AppError.INVALID_PAYLOAD,
        context: "company.update.validation",
        code: 400,
      });
    }

    nextInput.operator_SPC_password = await encryptCompanyPassword(
      nextOperator,
      newPassword,
    );
  } else if (
    company.operator_SPC_password &&
    nextOperator !== company.operator_SPC
  ) {
    // O operator_SPC é o EncryptionContext: ao trocá-lo, a senha atual
    // precisa ser recriptografada, senão deixa de ser descriptografável.
    const currentPassword = await decryptStoredPassword(company);

    nextInput.operator_SPC_password = await encryptCompanyPassword(
      nextOperator,
      currentPassword,
    );
  } else {
    nextInput.operator_SPC_password = undefined;
  }

  return updateCompany(id, nextInput);
}

async function decryptStoredPassword(company: {
  id: string;
  operator_SPC: string | null;
  operator_SPC_password: string | null;
}) {
  const encrypted = company.operator_SPC_password ?? "";

  if (company.operator_SPC) {
    try {
      const plain = await decryptCompanyPassword(company.operator_SPC, encrypted);
      if (plain) return plain;
    } catch {
      // Registros antigos foram criptografados com o id da empresa.
    }
  }

  const legacyPlain = await decryptCompanyPassword(company.id, encrypted);

  if (!legacyPlain) {
    throw new Error("Não foi possível descriptografar a senha do SPC");
  }

  return legacyPlain;
}
