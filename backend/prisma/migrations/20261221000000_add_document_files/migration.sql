-- Uploaded file bytes live in Postgres so the app needs no persistent disk
-- (required for serverless hosting such as Vercel).
CREATE TABLE "document_files" (
    "documentId" TEXT NOT NULL,
    "data" BYTEA NOT NULL,

    CONSTRAINT "document_files_pkey" PRIMARY KEY ("documentId")
);

ALTER TABLE "document_files" ADD CONSTRAINT "document_files_documentId_fkey" FOREIGN KEY ("documentId") REFERENCES "documents"("id") ON DELETE CASCADE ON UPDATE CASCADE;
