INSERT INTO "KvakJournalUser" ("authType", "telegramUserId")
SELECT 'telegram' as authType, telegramUsers."telegramUserId"
FROM (
  SELECT "telegramUserId"
  FROM "KvakJournalSetData"
  UNION
  SELECT "telegramUserId"
  FROM "KvakJournalLevelData"
  GROUP BY "telegramUserId"
) telegramUsers
WHERE "telegramUserId" NOT IN (
  SELECT "telegramUserId"
  FROM "KvakJournalUser"
);
