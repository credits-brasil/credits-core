import cron from "node-cron";

import { prisma } from "@/repositories/prisma";

/**
 * Nenhum código vive mais que 30 min (OTP de login) e nenhum token de reset mais que ~12 min,
 * então tudo com mais de 1h já está vencido ou usado. A folga evita apagar um código
 * que acabou de ser enviado perto da meia-noite.
 */
const KEEP_RECENT_MINUTES = 60;

export async function cleanupVerificationCodes() {
  const { count } = await prisma.verificationCode.deleteMany({
    where: { createdAt: { lt: new Date(Date.now() - 1000 * 60 * KEEP_RECENT_MINUTES) } },
  });

  return count;
}

/** Limpa a tabela verification_codes todos os dias às 00h (horário de Brasília). */
export function scheduleVerificationCodesCleanup() {
  cron.schedule(
    "0 0 * * *",
    async () => {
      try {
        const count = await cleanupVerificationCodes();
        console.log(`🧹 verification_codes: ${count} registro(s) removido(s).`);
      } catch (error) {
        console.error("Falha ao limpar verification_codes:", error);
      }
    },
    { timezone: "America/Sao_Paulo" },
  );
}
