export type CompanyUserRole = "ADMIN" | "USER" | "OPERATOR";

export interface CompanyUserCreateBody {
  user?: string;
  name: string;
  cpf: string;
  email?: string;
  phone: string;
  role?: CompanyUserRole;
  status?: "ACTIVE" | "INACTIVE";
  products?: string[];
  enabledInputs?: Record<string, Record<string, string[]>>;
}

export interface CompanyUserUpdateBody {
  user?: string;
  name?: string;
  cpf?: string;
  email?: string;
  phone?: string;
  password?: string;
  role?: CompanyUserRole;
  status?: "ACTIVE" | "INACTIVE";
  products?: string[];
  enabledInputs?: Record<string, Record<string, string[]>>;
}

export interface CompanyUserIdParams {
  id: string;
}

export interface CompanyUserCompanyIdParams {
  companyId: string;
}

export interface CompanyUserLookupQuery {
  cpf: string;
}
