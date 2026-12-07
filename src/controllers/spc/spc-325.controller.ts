import { FastifyReply, FastifyRequest } from "fastify";

import { SPCUseCases } from "@/use-cases/spc";

import { FriendlyError } from "@/utils/friendly-error";

import { AppError, AppMessages } from "@/constants/spc";
import { requireUserCompany } from "@/utils/user-auth";
import { assertProductInputsEnabled } from "@/use-cases/product";

export const spc325Controller = async (
  request: FastifyRequest<{
    Body: {
      document: string;
      typeDocument: "CPF" | "CNPJ";
      insumos: string[];
      companyId: string;
      telefone?: string;
    };
  }>,
  reply: FastifyReply,
) => {
  const controllerStartedAt = Date.now();


  const { document, typeDocument, insumos, companyId } = request.body;

  const authStartedAt = Date.now();
  const authenticatedUser = await requireUserCompany(request, reply, companyId, "325");
  if (!authenticatedUser) return;
  const authMs = Date.now() - authStartedAt;

  const spcUseCases = new SPCUseCases();

  try {
    await assertProductInputsEnabled("325", typeDocument, insumos, authenticatedUser.enabledInputs);
    const useCaseStartedAt = Date.now();
    const spc = await spcUseCases.spc325(document, typeDocument, insumos, {
      userId: authenticatedUser.id,
      userName: authenticatedUser.name,
      companyId: authenticatedUser.companyId,
      companyName: authenticatedUser.companyName,
      telefone: request.body.telefone,
      ip: request.ip,
      host: request.headers.host ?? "",
    });
    const useCaseMs = Date.now() - useCaseStartedAt;

    request.log.info({
      authMs,
      useCaseMs,
      controllerMs: Date.now() - controllerStartedAt,
    }, "SPC 325 request timing");

    return reply
      .code(200)
      .send({
        statusCode: 200,
        message: AppMessages.GET_ALL_BRANDS_SUCCESS,
        spc,
      });
  } catch (error: unknown) {
    if (error instanceof FriendlyError) {
      return reply
        .code((error as FriendlyError).code)
        .send({
          statusCode: (error as FriendlyError).code,
          message: (error as FriendlyError).message,
        });
    } else {
      return reply
        .code(500)
        .send({ statusCode: 500, message: AppError.INTERNAL_SERVER_ERROR });
    }
  }
};
