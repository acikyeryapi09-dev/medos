-- Make user_id nullable in shifts table to support legacy/integer user IDs
-- This allows shifts to be started even if the user ID is not a UUID

DO $$
BEGIN
    ALTER TABLE shifts ALTER COLUMN user_id DROP NOT NULL;
EXCEPTION
    WHEN OTHERS THEN
        RAISE NOTICE 'Could not alter column user_id (it might not exist or be different): %', SQLERRM;
END $$;
