-- Seed identities are database constraints so concurrent seed processes cannot
-- create duplicate records.
CREATE UNIQUE INDEX "Space_name_key" ON "Space"("name");

CREATE UNIQUE INDEX "Quest_spaceId_title_key" ON "Quest"("spaceId", "title");

-- PostgreSQL normally considers NULL values distinct in a unique index. Root
-- steps have a NULL parentStepId, so NULLS NOT DISTINCT makes their identity
-- (questId, NULL, title) unique as well as child-step identities.
CREATE UNIQUE INDEX "Step_questId_parentStepId_title_key"
ON "Step"("questId", "parentStepId", "title") NULLS NOT DISTINCT;
