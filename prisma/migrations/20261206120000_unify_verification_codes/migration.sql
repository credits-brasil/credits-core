-- Códigos de redefinição de senha e OTP de login passam a usar a mesma tabela:
-- password_reset_codes → verification_codes. As linhas existentes ficam como PASSWORD_RESET.

-- Enums
ALTER TYPE "PasswordResetTarget" RENAME TO "VerificationCodeTarget";
CREATE TYPE "VerificationCodePurpose" AS ENUM ('PASSWORD_RESET', 'LOGIN_OTP');

-- Tabela e colunas
ALTER TABLE "password_reset_codes" RENAME TO "verification_codes";
ALTER TABLE "verification_codes" RENAME COLUMN "resetToken" TO "token";
ALTER TABLE "verification_codes" RENAME COLUMN "codeExpiresAt" TO "expiresAt";
ALTER TABLE "verification_codes" RENAME COLUMN "resetTokenExpiresAt" TO "tokenExpiresAt";
ALTER TABLE "verification_codes"
  ADD COLUMN "purpose" "VerificationCodePurpose" NOT NULL DEFAULT 'PASSWORD_RESET';

-- Constraints e índices com os nomes que o Prisma espera
ALTER TABLE "verification_codes" RENAME CONSTRAINT "password_reset_codes_pkey" TO "verification_codes_pkey";
ALTER TABLE "verification_codes" RENAME CONSTRAINT "password_reset_codes_adminId_fkey" TO "verification_codes_adminId_fkey";
ALTER TABLE "verification_codes" RENAME CONSTRAINT "password_reset_codes_userId_fkey" TO "verification_codes_userId_fkey";
ALTER INDEX "password_reset_codes_resetToken_key" RENAME TO "verification_codes_token_key";
ALTER INDEX "password_reset_codes_adminId_codeExpiresAt_idx" RENAME TO "verification_codes_adminId_expiresAt_idx";
ALTER INDEX "password_reset_codes_userId_codeExpiresAt_idx" RENAME TO "verification_codes_userId_expiresAt_idx";
ALTER INDEX "password_reset_codes_target_createdAt_idx" RENAME TO "verification_codes_target_createdAt_idx";
