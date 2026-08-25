CREATE TYPE "QueryStatus" AS ENUM ('STREAMING', 'COMPLETED', 'FAILED');

CREATE TABLE "queries" (
    "id" TEXT NOT NULL,
    "organizationId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "question" TEXT NOT NULL,
    "answer" TEXT,
    "sourceChunkIds" TEXT[],
    "promptTokens" INTEGER,
    "completionTokens" INTEGER,
    "status" "QueryStatus" NOT NULL DEFAULT 'STREAMING',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "queries_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "queries_organizationId_idx" ON "queries"("organizationId");

ALTER TABLE "queries" ADD CONSTRAINT "queries_organizationId_fkey" FOREIGN KEY ("organizationId") REFERENCES "organizations"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "queries" ADD CONSTRAINT "queries_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
