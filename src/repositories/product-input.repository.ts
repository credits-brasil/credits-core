import { prisma } from "./prisma";

type TypeDocument = "CPF" | "CNPJ";

export const listProductInputs = () => {
  return prisma.productInput.findMany({
    select: {
      productCode: true,
      typeDocument: true,
      inputCode: true,
      label: true,
      enabled: true,
    },
    orderBy: [{ productCode: "asc" }, { typeDocument: "asc" }, { label: "asc" }],
  });
};

export const listProductInputsFor = (productCode: string, typeDocument: TypeDocument) => {
  return prisma.productInput.findMany({
    where: { productCode, typeDocument },
    select: { inputCode: true, label: true, enabled: true },
  });
};

/** Deixa habilitados só os insumos em `enabledCodes`; os demais do produto/tipo ficam desabilitados. */
export const setProductInputsEnabled = (
  productCode: string,
  typeDocument: TypeDocument,
  enabledCodes: string[],
) => {
  return prisma.$transaction([
    prisma.productInput.updateMany({
      where: { productCode, typeDocument, inputCode: { in: enabledCodes } },
      data: { enabled: true },
    }),
    prisma.productInput.updateMany({
      where: { productCode, typeDocument, inputCode: { notIn: enabledCodes } },
      data: { enabled: false },
    }),
  ]);
};
