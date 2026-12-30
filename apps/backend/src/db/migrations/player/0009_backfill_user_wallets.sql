INSERT INTO "wallets" ("user_id", "wallet_type")
SELECT "id", 'PERSONAL' FROM "users"
WHERE "role" <> 'ADMIN'
ON CONFLICT ("user_id") DO NOTHING;
