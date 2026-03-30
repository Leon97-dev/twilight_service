DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'FreeMoneySource') THEN
    CREATE TYPE "FreeMoneySource" AS ENUM ('REFERRAL_REWARD', 'EVENT_REWARD', 'GIFT');
  END IF;
END $$;

ALTER TABLE "User"
  ADD COLUMN IF NOT EXISTS "chargedMoney" INTEGER NOT NULL DEFAULT 0;

ALTER TABLE "User"
  ADD COLUMN IF NOT EXISTS "freeMoney" INTEGER NOT NULL DEFAULT 0;

CREATE TABLE IF NOT EXISTS "FreeMoneyGrant" (
  "id" SERIAL PRIMARY KEY,
  "userId" INTEGER NOT NULL,
  "sourceType" "FreeMoneySource" NOT NULL,
  "amount" INTEGER NOT NULL,
  "remainingAmount" INTEGER NOT NULL,
  "expiresAt" TIMESTAMP(3),
  "description" TEXT,
  "sourceUserId" INTEGER,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS "FreeMoneyGrant_userId_expiresAt_idx"
  ON "FreeMoneyGrant"("userId", "expiresAt");

CREATE INDEX IF NOT EXISTS "FreeMoneyGrant_sourceType_idx"
  ON "FreeMoneyGrant"("sourceType");

CREATE INDEX IF NOT EXISTS "FreeMoneyGrant_sourceUserId_idx"
  ON "FreeMoneyGrant"("sourceUserId");

CREATE UNIQUE INDEX IF NOT EXISTS "FreeMoneyGrant_userId_sourceType_sourceUserId_key"
  ON "FreeMoneyGrant"("userId", "sourceType", "sourceUserId");

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'FreeMoneyGrant_userId_fkey') THEN
    ALTER TABLE "FreeMoneyGrant"
      ADD CONSTRAINT "FreeMoneyGrant_userId_fkey"
      FOREIGN KEY ("userId") REFERENCES "User"("id")
      ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'FreeMoneyGrant_sourceUserId_fkey') THEN
    ALTER TABLE "FreeMoneyGrant"
      ADD CONSTRAINT "FreeMoneyGrant_sourceUserId_fkey"
      FOREIGN KEY ("sourceUserId") REFERENCES "User"("id")
      ON DELETE SET NULL ON UPDATE CASCADE;
  END IF;
END $$;

INSERT INTO "FreeMoneyGrant" (
  "userId",
  "sourceType",
  "amount",
  "remainingAmount",
  "description"
)
SELECT
  u."id",
  'EVENT_REWARD'::"FreeMoneySource",
  u."freeMoney",
  u."freeMoney",
  '기존 무료 머니 이관'
FROM "User" u
WHERE u."freeMoney" > 0
  AND NOT EXISTS (
    SELECT 1
    FROM "FreeMoneyGrant" g
    WHERE g."userId" = u."id"
  );

UPDATE "User" u
SET "referralBenefitGranted" = FALSE
WHERE u."referredById" IS NOT NULL
  AND NOT EXISTS (
    SELECT 1
    FROM "FreeMoneyGrant" g
    WHERE g."sourceType" = 'REFERRAL_REWARD'::"FreeMoneySource"
      AND g."sourceUserId" = u."id"
  );
