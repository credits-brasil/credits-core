import { prisma } from "./prisma";

const productSelect = {
  code: true,
  name: true,
  type: true,
  active: true,
  sortOrder: true,
} as const;

export const listProducts = () => {
  return prisma.product.findMany({
    select: productSelect,
    orderBy: [{ sortOrder: "asc" }, { code: "asc" }],
  });
};

export const listActiveProductCodes = async () => {
  const products = await prisma.product.findMany({
    where: { active: true },
    select: { code: true },
  });

  return products.map((product) => product.code);
};

export const findProductByCode = (code: string) => {
  return prisma.product.findUnique({ where: { code }, select: productSelect });
};

export const updateProduct = (code: string, data: { name?: string; active?: boolean }) => {
  return prisma.product.update({ where: { code }, data, select: productSelect });
};

/** Grava a ordem de exibição: o primeiro código fica com sortOrder 1. */
export const setProductsOrder = (codes: string[]) => {
  return prisma.$transaction(
    codes.map((code, index) =>
      prisma.product.update({ where: { code }, data: { sortOrder: index + 1 } }),
    ),
  );
};
