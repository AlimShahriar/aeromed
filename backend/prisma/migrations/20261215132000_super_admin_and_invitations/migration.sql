-- Extend existing roles without changing existing user assignments.
ALTER TYPE "UserRole" ADD VALUE 'super_admin';

ALTER TABLE "User"
ADD COLUMN "emailVerifiedAt" TIMESTAMP(3);

CREATE INDEX "User_role_idx" ON "User"("role");

CREATE TABLE "AdminInvitation" (
    "id" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "tokenHash" TEXT NOT NULL,
    "invitedById" TEXT NOT NULL,
    "acceptedById" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "acceptedAt" TIMESTAMP(3),
    "revokedAt" TIMESTAMP(3),
    CONSTRAINT "AdminInvitation_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "SuperAdminBootstrap" (
    "id" TEXT NOT NULL,
    "completedAt" TIMESTAMP(3),
    "completedById" TEXT,
    CONSTRAINT "SuperAdminBootstrap_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "AdminInvitation_tokenHash_key"
ON "AdminInvitation"("tokenHash");

CREATE INDEX "AdminInvitation_email_createdAt_idx"
ON "AdminInvitation"("email", "createdAt");

CREATE INDEX "AdminInvitation_expiresAt_idx"
ON "AdminInvitation"("expiresAt");

CREATE UNIQUE INDEX "SuperAdminBootstrap_completedById_key"
ON "SuperAdminBootstrap"("completedById");

ALTER TABLE "AdminInvitation"
ADD CONSTRAINT "AdminInvitation_invitedById_fkey"
FOREIGN KEY ("invitedById") REFERENCES "User"("id")
ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "AdminInvitation"
ADD CONSTRAINT "AdminInvitation_acceptedById_fkey"
FOREIGN KEY ("acceptedById") REFERENCES "User"("id")
ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "SuperAdminBootstrap"
ADD CONSTRAINT "SuperAdminBootstrap_completedById_fkey"
FOREIGN KEY ("completedById") REFERENCES "User"("id")
ON DELETE RESTRICT ON UPDATE CASCADE;

INSERT INTO "SuperAdminBootstrap" ("id") VALUES ('initial');
