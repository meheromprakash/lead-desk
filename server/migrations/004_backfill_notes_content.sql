-- 003 filtered on the wrong condition, so no note was copied.
UPDATE notes SET content = body WHERE content IS NULL;