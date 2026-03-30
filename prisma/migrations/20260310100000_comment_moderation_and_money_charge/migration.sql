DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'CommentReportStatus') THEN
    CREATE TYPE "CommentReportStatus" AS ENUM ('PENDING', 'RESOLVED', 'REJECTED');
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'PaymentProvider') THEN
    CREATE TYPE "PaymentProvider" AS ENUM ('PORTONE');
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'MoneyChargeStatus') THEN
    CREATE TYPE "MoneyChargeStatus" AS ENUM ('PENDING', 'PAID', 'FAILED', 'CANCELED');
  END IF;
END $$;

CREATE TABLE IF NOT EXISTS "CommentBlock" (
  "userId" integer NOT NULL,
  "commentId" integer NOT NULL,
  "createdAt" timestamp(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "CommentBlock_pkey" PRIMARY KEY ("userId", "commentId")
);

CREATE INDEX IF NOT EXISTS "CommentBlock_commentId_idx"
ON "CommentBlock"("commentId");

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'CommentBlock_userId_fkey') THEN
    ALTER TABLE "CommentBlock"
    ADD CONSTRAINT "CommentBlock_userId_fkey"
    FOREIGN KEY ("userId") REFERENCES "User"("id")
    ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'CommentBlock_commentId_fkey') THEN
    ALTER TABLE "CommentBlock"
    ADD CONSTRAINT "CommentBlock_commentId_fkey"
    FOREIGN KEY ("commentId") REFERENCES "Comment"("id")
    ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
END $$;

CREATE TABLE IF NOT EXISTS "CommentReport" (
  "id" serial PRIMARY KEY,
  "commentId" integer NOT NULL,
  "reporterId" integer NOT NULL,
  "reason" text NOT NULL,
  "status" "CommentReportStatus" NOT NULL DEFAULT 'PENDING',
  "createdAt" timestamp(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "resolvedAt" timestamp(3)
);

CREATE UNIQUE INDEX IF NOT EXISTS "CommentReport_commentId_reporterId_key"
ON "CommentReport"("commentId", "reporterId");

CREATE INDEX IF NOT EXISTS "CommentReport_reporterId_idx"
ON "CommentReport"("reporterId");

CREATE INDEX IF NOT EXISTS "CommentReport_status_idx"
ON "CommentReport"("status");

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'CommentReport_commentId_fkey') THEN
    ALTER TABLE "CommentReport"
    ADD CONSTRAINT "CommentReport_commentId_fkey"
    FOREIGN KEY ("commentId") REFERENCES "Comment"("id")
    ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'CommentReport_reporterId_fkey') THEN
    ALTER TABLE "CommentReport"
    ADD CONSTRAINT "CommentReport_reporterId_fkey"
    FOREIGN KEY ("reporterId") REFERENCES "User"("id")
    ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
END $$;

CREATE TABLE IF NOT EXISTS "MoneyCharge" (
  "id" serial PRIMARY KEY,
  "userId" integer NOT NULL,
  "provider" "PaymentProvider" NOT NULL DEFAULT 'PORTONE',
  "paymentId" text NOT NULL,
  "orderName" text NOT NULL,
  "amount" integer NOT NULL,
  "status" "MoneyChargeStatus" NOT NULL DEFAULT 'PENDING',
  "paidAt" timestamp(3),
  "failedAt" timestamp(3),
  "canceledAt" timestamp(3),
  "receiptUrl" text,
  "rawResponse" jsonb,
  "createdAt" timestamp(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" timestamp(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE UNIQUE INDEX IF NOT EXISTS "MoneyCharge_paymentId_key"
ON "MoneyCharge"("paymentId");

CREATE INDEX IF NOT EXISTS "MoneyCharge_userId_idx"
ON "MoneyCharge"("userId");

CREATE INDEX IF NOT EXISTS "MoneyCharge_status_idx"
ON "MoneyCharge"("status");

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'MoneyCharge_userId_fkey') THEN
    ALTER TABLE "MoneyCharge"
    ADD CONSTRAINT "MoneyCharge_userId_fkey"
    FOREIGN KEY ("userId") REFERENCES "User"("id")
    ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
END $$;
