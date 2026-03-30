DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_type WHERE typname = 'UserRole') THEN
    CREATE TYPE "Role_new" AS ENUM ('USER', 'ADMIN', 'SUPER_ADMIN');

    ALTER TABLE "User"
    ALTER COLUMN "role" DROP DEFAULT;

    ALTER TABLE "User"
    ALTER COLUMN "role" TYPE "Role_new"
    USING (
      CASE
        WHEN "role"::text IN ('READER', 'AUTHOR') THEN 'USER'::"Role_new"
        WHEN "role"::text = 'ADMIN' THEN 'ADMIN'::"Role_new"
        WHEN "role"::text = 'SUPER_ADMIN' THEN 'SUPER_ADMIN'::"Role_new"
        ELSE 'USER'::"Role_new"
      END
    );

    DROP TYPE "UserRole";

    ALTER TYPE "Role_new" RENAME TO "Role";

    ALTER TABLE "User"
    ALTER COLUMN "role" SET DEFAULT 'USER'::"Role";
  END IF;
END $$;
