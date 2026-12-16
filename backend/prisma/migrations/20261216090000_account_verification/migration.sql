ALTER TABLE "User"
ADD COLUMN "phoneNormalized" TEXT,
ADD COLUMN "emailVerificationTokenHash" TEXT,
ADD COLUMN "emailVerificationExpiresAt" TIMESTAMP(3),
ADD COLUMN "emailVerificationSentAt" TIMESTAMP(3),
ADD COLUMN "passwordResetTokenHash" TEXT,
ADD COLUMN "passwordResetExpiresAt" TIMESTAMP(3),
ADD COLUMN "passwordResetSentAt" TIMESTAMP(3),
ADD COLUMN "phoneVerifiedAt" TIMESTAMP(3),
ADD COLUMN "phoneOtpHash" TEXT,
ADD COLUMN "phoneOtpExpiresAt" TIMESTAMP(3),
ADD COLUMN "phoneOtpSentAt" TIMESTAMP(3),
ADD COLUMN "phoneOtpAttempts" INTEGER NOT NULL DEFAULT 0;

CREATE UNIQUE INDEX "User_phoneNormalized_key" ON "User"("phoneNormalized");
CREATE UNIQUE INDEX "User_emailVerificationTokenHash_key" ON "User"("emailVerificationTokenHash");
CREATE UNIQUE INDEX "User_passwordResetTokenHash_key" ON "User"("passwordResetTokenHash");
