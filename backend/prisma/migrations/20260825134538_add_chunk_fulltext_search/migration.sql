-- Full-text search column, auto-maintained by PostgreSQL from content.
ALTER TABLE "document_chunks"
  ADD COLUMN "tsv" tsvector GENERATED ALWAYS AS (to_tsvector('english', "content")) STORED;

CREATE INDEX "document_chunks_tsv_idx" ON "document_chunks" USING GIN ("tsv");
