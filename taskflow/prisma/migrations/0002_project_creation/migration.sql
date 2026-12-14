ALTER TABLE "Project" ADD COLUMN "description" TEXT;
ALTER TABLE "Project" ADD COLUMN "nameKey" TEXT;
CREATE UNIQUE INDEX "Project_nameKey_key" ON "Project"("nameKey");
