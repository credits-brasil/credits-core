import { CreateCompanyInput, UpdateCompanyInput } from "@/interfaces/company";

import { CompanyStatus } from "../generated/prisma/enums";

import { prisma } from "./prisma";
import { listActiveProductCodes } from "./product.repository";
import { intersectEnabledInputs } from "@/use-cases/product";
import { isWithinTrial, parseProductTrials } from "@/utils/product-trials";

export const createCompany = (data: CreateCompanyInput) => {
  return prisma.company.create({ data });
};

export const findCompanyById = (id: string) => {
  return prisma.company.findUnique({ where: { id } });
};

export const findCompanyByCnpj = (cnpj: string) => {
  return prisma.company.findFirst({ where: { cnpj } });
};

export const listCompanies = (search?: string) => {
  const term = search?.trim();

  return prisma.company.findMany({
    where: {
      status: { not: CompanyStatus.DELETED },
      ...(term
        ? {
            OR: [
              { name: { contains: term, mode: "insensitive" } },
              { cnpj: { contains: term, mode: "insensitive" } },
              { operator_SPC: { contains: term, mode: "insensitive" } },
            ],
          }
        : {}),
    },
    orderBy: { createdAt: "desc" },
  });
};

export const listCompaniesByUser = async (userId: string) => {
  const activeProducts = await listActiveProductCodes();

  return prisma.companyUser
    .findMany({
      where: {
        userId,
        status: { not: "INACTIVE" },
        company: {
          status: { not: CompanyStatus.DELETED },
        },
      },
      select: {
        role: true,
        status: true,
        products: true,
        enabledInputs: true,
        company: {
          select: {
            id: true,
            name: true,
            cnpj: true,
            status: true,
            products: true,
            enabledInputs: true,
            productTrials: true,
          },
        },
      },
      orderBy: { createdAt: "desc" },
    })
    .then((relations) =>
      relations.map(({ company: { productTrials, ...company }, ...relation }) => {
        const trials = parseProductTrials(productTrials);
        // Produtos que o usuário realmente pode consultar: ativos, dele, liberados pela empresa
        // e, se estiverem em degustação, dentro do período.
        const products = company.products.filter(
          (code) =>
            relation.products.includes(code) &&
            activeProducts.includes(code) &&
            (!trials[code] || isWithinTrial(trials[code])),
        );
        return {
        ...company,
        products,
        // Degustações dos produtos acima, para a plataforma marcar esses produtos.
        productTrials: Object.fromEntries(
          products.filter((code) => trials[code]).map((code) => [code, trials[code]]),
        ),
        // Insumos que o usuário pode consultar: habilitados na empresa e para ele.
        enabledInputs: intersectEnabledInputs(company.enabledInputs, relation.enabledInputs),
        role: relation.role,
        companyStatus: relation.status,
        };
      })
    );
};

export const updateCompany = (id: string, data: UpdateCompanyInput) => {
  return prisma.company.update({ where: { id }, data });
};

export const softDeleteCompany = (id: string) => {
  return prisma.company.update({
    where: { id },
    data: { status: CompanyStatus.DELETED },
  });
};
