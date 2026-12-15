UPDATE "KvakJournalSetData" s
SET "userId" = (
  SELECT u."id"
  FROM "KvakJournalUser" u
  WHERE u."telegramUserId" = s."telegramUserId"
);

UPDATE "KvakJournalLevelData" l
SET "userId" = (
  SELECT u."id"
  FROM "KvakJournalUser" u
  WHERE u."telegramUserId" = l."telegramUserId"
);
