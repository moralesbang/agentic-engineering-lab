BEGIN IMMEDIATE;
-- CreateTable
CREATE TABLE "User" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "emailKey" TEXT,
    "passwordHash" TEXT,
    "registeredAt" DATETIME,
    CHECK (("emailKey" IS NULL AND "passwordHash" IS NULL AND "registeredAt" IS NULL)
        OR ("emailKey" IS NOT NULL AND "passwordHash" IS NOT NULL AND "registeredAt" IS NOT NULL))
);

-- CreateTable
CREATE TABLE "Session" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "userId" TEXT NOT NULL,
    "credentialDigest" BLOB NOT NULL CHECK (typeof("credentialDigest") = 'blob' AND length("credentialDigest") = 32),
    "contextId" TEXT NOT NULL,
    "createdAt" DATETIME NOT NULL,
    "lastActivityAt" DATETIME NOT NULL,
    "absoluteExpiresAt" DATETIME,
    "revokedAt" DATETIME,
    "endReason" TEXT,
    CHECK (("revokedAt" IS NULL) = ("endReason" IS NULL)),
    CONSTRAINT "Session_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "Attempt" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "budget" TEXT NOT NULL,
    "scopeDigest" BLOB NOT NULL CHECK (typeof("scopeDigest") = 'blob' AND length("scopeDigest") = 32),
    "occurredAt" DATETIME NOT NULL
);

-- CreateTable
CREATE TABLE "ProjectMembership" (
    "projectId" TEXT NOT NULL PRIMARY KEY,
    "userId" TEXT NOT NULL,
    "nameKey" TEXT NOT NULL,
    CONSTRAINT "ProjectMembership_projectId_fkey" FOREIGN KEY ("projectId") REFERENCES "Project" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "ProjectMembership_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- Keep issue foreign keys and preserve unassigned projects verbatim.
DROP INDEX "Project_nameKey_key";
ALTER TABLE "Project" DROP COLUMN "nameKey";

-- CreateIndex
CREATE UNIQUE INDEX "User_emailKey_key" ON "User"("emailKey");

-- CreateIndex
CREATE UNIQUE INDEX "Session_credentialDigest_key" ON "Session"("credentialDigest");

-- CreateIndex
CREATE UNIQUE INDEX "Session_contextId_key" ON "Session"("contextId");

-- CreateIndex
CREATE INDEX "Session_userId_idx" ON "Session"("userId");

-- CreateIndex
CREATE INDEX "Session_absoluteExpiresAt_idx" ON "Session"("absoluteExpiresAt");

-- CreateIndex
CREATE INDEX "Session_lastActivityAt_idx" ON "Session"("lastActivityAt");

-- CreateIndex
CREATE INDEX "Attempt_budget_scopeDigest_occurredAt_idx" ON "Attempt"("budget", "scopeDigest", "occurredAt");

-- CreateIndex
CREATE UNIQUE INDEX "ProjectMembership_userId_nameKey_key" ON "ProjectMembership"("userId", "nameKey");
COMMIT;
