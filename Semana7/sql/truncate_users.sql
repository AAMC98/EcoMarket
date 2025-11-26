-- Truncate (delete) users table content for shards
-- Using DELETE to keep compatibility across Postgres versions
DELETE FROM public.users;
