import { FastifyReply, FastifyRequest } from "fastify";

import { AppError } from "@/constants/company";
import { FriendlyError } from "@/utils";
import { requireAdmin } from "@/utils/admin-auth";
import { logPlatformAction } from "@/utils/platform-log";
import {
  productCatalogUseCase,
  productDisabledInputsUseCase,
  productListWithInputsUseCase,
  productReorderUseCase,
  productUpdateInputsUseCase,
  productUpdateUseCase,
} from "@/use-cases/product";
import { findProductByCode } from "@/repositories/product.repository";

function sendError(reply: FastifyReply, error: unknown) {
  if (error instanceof FriendlyError) {
    return reply.code(error.code).send({ statusCode: error.code, message: error.message });
  }

  console.error("product controller error:", error);
  return reply.code(500).send({ statusCode: 500, message: AppError.INTERNAL_SERVER_ERROR });
}

/** Manager: produtos com todos os insumos opcionais. */
export const productListController = async (request: FastifyRequest, reply: FastifyReply) => {
  if (!(await requireAdmin(request, reply))) return;

  try {
    const products = await productListWithInputsUseCase();
    return reply.code(200).send({ statusCode: 200, products });
  } catch (error) {
    return sendError(reply, error);
  }
};

/** Manager: define quais insumos ficam habilitados para um produto e tipo de documento. */
export const productUpdateInputsController = async (
  request: FastifyRequest<{
    Params: { code: string };
    Body: { typeDocument: "CPF" | "CNPJ"; enabledInputs: string[] };
  }>,
  reply: FastifyReply,
) => {
  if (!(await requireAdmin(request, reply))) return;

  const { code } = request.params;
  const { typeDocument, enabledInputs } = request.body ?? {};

  try {
    const previousState = (await productListWithInputsUseCase()).find(
      (product) => product.code === code,
    );
    const product = await productUpdateInputsUseCase(code, typeDocument, enabledInputs);

    await logPlatformAction(request, {
      action: "PRODUCT_INPUTS_UPDATE",
      entity: "PRODUCT",
      previousState: previousState ?? null,
      newState: product,
      metadata: { productCode: code, typeDocument },
    });

    return reply.code(200).send({
      statusCode: 200,
      message: "Insumos do produto atualizados com sucesso.",
      product,
    });
  } catch (error) {
    return sendError(reply, error);
  }
};

/** App do cliente: códigos dos insumos desabilitados por produto e tipo de documento. */
export const productDisabledInputsController = async (
  _request: FastifyRequest,
  reply: FastifyReply,
) => {
  try {
    const products = await productDisabledInputsUseCase();
    return reply.code(200).send({ statusCode: 200, products });
  } catch (error) {
    return sendError(reply, error);
  }
};

/** Manager: edita nome e situação (ativo/inativo) do produto. */
export const productUpdateController = async (
  request: FastifyRequest<{
    Params: { code: string };
    Body: { name?: string; active?: boolean };
  }>,
  reply: FastifyReply,
) => {
  if (!(await requireAdmin(request, reply))) return;

  const { code } = request.params;

  try {
    const previousState = await findProductByCode(code);
    const product = await productUpdateUseCase(code, request.body ?? {});

    await logPlatformAction(request, {
      action: "PRODUCT_UPDATE",
      entity: "PRODUCT",
      previousState,
      newState: product,
      metadata: { productCode: code },
    });

    return reply.code(200).send({
      statusCode: 200,
      message: "Produto atualizado com sucesso.",
      product,
    });
  } catch (error) {
    return sendError(reply, error);
  }
};

/** Manager: grava a ordem de exibição dos produtos. */
export const productReorderController = async (
  request: FastifyRequest<{ Body: { codes: string[] } }>,
  reply: FastifyReply,
) => {
  if (!(await requireAdmin(request, reply))) return;

  try {
    const products = await productReorderUseCase(request.body?.codes);

    await logPlatformAction(request, {
      action: "PRODUCT_REORDER",
      entity: "PRODUCT",
      previousState: null,
      newState: products.map((product) => product.code),
    });

    return reply.code(200).send({
      statusCode: 200,
      message: "Ordem dos produtos atualizada com sucesso.",
      products,
    });
  } catch (error) {
    return sendError(reply, error);
  }
};

/** App do cliente: produtos ativos com nome e ordem do banco. */
export const productCatalogController = async (_request: FastifyRequest, reply: FastifyReply) => {
  try {
    const products = await productCatalogUseCase();
    return reply.code(200).send({ statusCode: 200, products });
  } catch (error) {
    return sendError(reply, error);
  }
};
