import { AppError } from "@/constants/user";
import { findCompanyById } from "@/repositories/company.repository";
import {
  findCompanyUserById,
  updateCompanyUser,
  updateUser,
} from "@/repositories/user.repository";
import { FriendlyError } from "@/utils";
import { normalizeUserEnabledInputs } from "@/use-cases/product";
import { normalizeUserProducts } from "./user-create.use-case";

const normalizeUserRole = (role?: "ADMIN" | "USER" | "OPERATOR") => {
  if (role === "OPERATOR") {
    return "USER" as const;
  }

  return (role ?? "USER") as "ADMIN" | "USER";
};

export async function userUpdateUseCase(
  companyId: string,
  userRelationId: string,
  input: { name?: string; cpf?: string; email?: string; phone?: string; password?: string; role?: "ADMIN" | "USER" | "OPERATOR"; status?: "ACTIVE" | "INACTIVE"; products?: string[]; enabledInputs?: Record<string, Record<string, string[]>> },
) {
  const company = await findCompanyById(companyId);

  if (!company || company.status === "DELETED") {
    throw new FriendlyError({
      message: AppError.COMPANY_NOT_FOUND,
      context: "user.update.companyNotFound",
      code: 404,
    });
  }

  const relation = await findCompanyUserById(userRelationId);

  if (!relation || relation.companyId !== companyId) {
    throw new FriendlyError({
      message: AppError.USER_NOT_FOUND,
      context: "user.update.notFound",
      code: 404,
    });
  }

  if (input.name || input.password || input.email || input.phone || input.cpf) {
    await updateUser(relation.userId, {
      name: input.name?.trim(),
      cpf: input.cpf?.trim(),
      email: input.email?.trim().toLowerCase(),
      phone: input.phone?.trim(),
      password: input.password?.trim(),
    });
  }

  const products =
    input.products !== undefined
      ? await normalizeUserProducts(input.products, company.products)
      : undefined;

  // Recalcula quando produtos ou insumos mudam: produto recém-liberado sem lista recebe os insumos da empresa.
  const enabledInputs =
    input.enabledInputs !== undefined || products !== undefined
      ? normalizeUserEnabledInputs(
          input.enabledInputs ?? relation.enabledInputs,
          products ?? relation.products,
          company.enabledInputs,
        )
      : undefined;

  return updateCompanyUser(userRelationId, {
    role: normalizeUserRole(input.role ?? relation.role),
    status: input.status ?? relation.status,
    products,
    enabledInputs,
  });
}
