ALTER TABLE "Chapter"
ADD COLUMN IF NOT EXISTS "price" integer NOT NULL DEFAULT 0;

CREATE TABLE IF NOT EXISTS "CommentLike" (
  "userId" integer NOT NULL,
  "commentId" integer NOT NULL,
  "createdAt" timestamp(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "CommentLike_pkey" PRIMARY KEY ("userId", "commentId")
);

CREATE INDEX IF NOT EXISTS "CommentLike_commentId_idx"
ON "CommentLike"("commentId");

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'CommentLike_userId_fkey'
  ) THEN
    ALTER TABLE "CommentLike"
    ADD CONSTRAINT "CommentLike_userId_fkey"
    FOREIGN KEY ("userId") REFERENCES "User"("id")
    ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'CommentLike_commentId_fkey'
  ) THEN
    ALTER TABLE "CommentLike"
    ADD CONSTRAINT "CommentLike_commentId_fkey"
    FOREIGN KEY ("commentId") REFERENCES "Comment"("id")
    ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
END $$;

CREATE TABLE IF NOT EXISTS "ChapterPurchase" (
  "id" serial PRIMARY KEY,
  "userId" integer NOT NULL,
  "novelId" integer NOT NULL,
  "chapterId" integer NOT NULL,
  "price" integer NOT NULL,
  "freeUsed" integer NOT NULL DEFAULT 0,
  "chargedUsed" integer NOT NULL DEFAULT 0,
  "createdAt" timestamp(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "ChapterPurchase_userId_chapterId_key" UNIQUE ("userId", "chapterId")
);

CREATE INDEX IF NOT EXISTS "ChapterPurchase_novelId_idx"
ON "ChapterPurchase"("novelId");

CREATE INDEX IF NOT EXISTS "ChapterPurchase_chapterId_idx"
ON "ChapterPurchase"("chapterId");

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'ChapterPurchase_userId_fkey'
  ) THEN
    ALTER TABLE "ChapterPurchase"
    ADD CONSTRAINT "ChapterPurchase_userId_fkey"
    FOREIGN KEY ("userId") REFERENCES "User"("id")
    ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'ChapterPurchase_novelId_fkey'
  ) THEN
    ALTER TABLE "ChapterPurchase"
    ADD CONSTRAINT "ChapterPurchase_novelId_fkey"
    FOREIGN KEY ("novelId") REFERENCES "Novel"("id")
    ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'ChapterPurchase_chapterId_fkey'
  ) THEN
    ALTER TABLE "ChapterPurchase"
    ADD CONSTRAINT "ChapterPurchase_chapterId_fkey"
    FOREIGN KEY ("chapterId") REFERENCES "Chapter"("id")
    ON DELETE CASCADE ON UPDATE CASCADE;
  END IF;
END $$;
