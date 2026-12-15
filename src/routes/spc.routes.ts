import { FastifyInstance } from "fastify";

import {
  spc11Controller,
  spc240Controller,
  spc246Controller,
  spc257Controller,
  spc323Controller,
  spc325Controller,
  spc337Controller,
  spc454Controller,
  spc515Controller,
  spc626Controller,
  spc627Controller,
  spc628Controller,
  spc629Controller,
  spc630Controller,
  spc631Controller,
  spc632Controller,
  spc633Controller,
  spc668Controller,
  spc674Controller,
  spc675Controller,
  spc676Controller,
  spc677Controller,
  spc678Controller,
  spc695Controller,
  spc940Controller,
} from "@/controllers/spc";

export async function spcRoutes(server: FastifyInstance) {
  // credit/325 Verificar as verticais de produtos

  server.post<{
    Body: { document: string; typeDocument: "CPF" | "CNPJ"; insumos: number[] };
  }>("/api/11", spc11Controller);

  server.post<{
    Body: { document: string; typeDocument: "CPF" | "CNPJ"; insumos: number[] };
  }>("/api/240", spc240Controller);

  server.post<{
    Body: { document: string; typeDocument: "CPF" | "CNPJ"; insumos: number[] };
  }>("/api/246", spc246Controller);

  server.post<{
    Body: { document: string; typeDocument: "CPF" | "CNPJ"; insumos: number[] };
  }>("/api/257", spc257Controller);

  server.post<{
    Body: { document: string; typeDocument: "CPF" | "CNPJ"; insumos: number[]; companyId: string; telefone?: string };
  }>("/api/323-spc-mix-mais", spc323Controller);

  server.post<{
    Body: {
      document: string;
      typeDocument: "CPF" | "CNPJ";
      insumos: string[];
      companyId: string;
      telefone?: string;
    };
  }>("/api/325-spc-maxi", spc325Controller);

  server.post<{
    Body: { document: string; typeDocument: "CPF" | "CNPJ"; insumos: number[]; companyId: string; telefone?: string };
  }>("/api/337-spc-relatorio", spc337Controller);

  server.post<{
    Body: { document: string; typeDocument: "CPF" | "CNPJ"; insumos: number[] };
  }>("/api/454", spc454Controller);

  server.post<{
    Body: { document: string; typeDocument: "CPF" | "CNPJ"; insumos: number[] };
  }>("/api/515", spc515Controller);

  server.post<{
    Body: { document: string; typeDocument: "CPF" | "CNPJ"; insumos: number[] };
  }>("/api/626", spc626Controller);

  server.post<{
    Body: { document: string; typeDocument: "CPF" | "CNPJ"; insumos: number[] };
  }>("/api/627", spc627Controller);

  server.post<{
    Body: { document: string; typeDocument: "CPF" | "CNPJ"; insumos: number[] };
  }>("/api/628", spc628Controller);

  server.post<{
    Body: { document: string; typeDocument: "CPF" | "CNPJ"; insumos: number[]; companyId: string; telefone?: string };
  }>("/api/629-spc-positivo-intermediario-pj", spc629Controller);

  server.post<{
    Body: { document: string; typeDocument: "CPF" | "CNPJ"; insumos: number[] };
  }>("/api/630-spc-positivo-basico", spc630Controller);

  server.post<{
    Body: { document: string; typeDocument: "CPF" | "CNPJ"; insumos: number[] };
  }>("/api/631", spc631Controller);

  server.post<{
    Body: { document: string; typeDocument: "CPF" | "CNPJ"; insumos: number[] };
  }>("/api/632-spc-avancada", spc632Controller);

  server.post<{
    Body: { document: string; typeDocument: "CPF" | "CNPJ"; insumos: number[] };
  }>("/api/633", spc633Controller);

  server.post<{
    Body: { document: string; typeDocument: "CPF" | "CNPJ"; insumos: number[]; companyId: string; telefone?: string };
  }>("/api/668-spc-avancada-pj", spc668Controller);

  server.post<{
    Body: { document: string; typeDocument: "CPF" | "CNPJ"; insumos: number[] };
  }>("/api/674", spc674Controller);

  server.post<{
    Body: { document: string; typeDocument: "CPF" | "CNPJ"; insumos: number[] };
  }>("/api/675-spc-positivo-intermediario-pf", spc675Controller);

  server.post<{
    Body: { document: string; typeDocument: "CPF" | "CNPJ"; insumos: number[] };
  }>("/api/676", spc676Controller);

  server.post<{
    Body: { document: string; typeDocument: "CPF" | "CNPJ"; insumos: number[] };
  }>("/api/677", spc677Controller);

  server.post<{
    Body: { document: string; typeDocument: "CPF" | "CNPJ"; insumos: number[] };
  }>("/api/678-spc-positivo-intermediario-pj", spc678Controller);

  server.post<{
    Body: { document: string; typeDocument: "CPF" | "CNPJ"; insumos: number[]; companyId: string; telefone?: string };
  }>("/api/695-spc-mais", spc695Controller);

  server.post<{
    Body: { document: string; typeDocument: "CPF" | "CNPJ"; insumos: number[] };
  }>("/api/940", spc940Controller);
}
