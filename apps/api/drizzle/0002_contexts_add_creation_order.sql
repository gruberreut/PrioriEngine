ALTER TABLE "contexts" ADD COLUMN "creation_order" bigint;
--> statement-breakpoint
UPDATE "contexts" SET "creation_order" = sub.rn
FROM (
	SELECT "id", ROW_NUMBER() OVER (ORDER BY "created_at", "slide_index", "id") AS rn
	FROM "contexts"
) AS sub
WHERE "contexts"."id" = sub."id";
--> statement-breakpoint
ALTER TABLE "contexts" ALTER COLUMN "creation_order" SET NOT NULL;
--> statement-breakpoint
ALTER TABLE "contexts" ALTER COLUMN "creation_order" ADD GENERATED ALWAYS AS IDENTITY (sequence name "contexts_creation_order_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 CACHE 1);
--> statement-breakpoint
SELECT setval('"contexts_creation_order_seq"', COALESCE((SELECT MAX("creation_order") FROM "contexts"), 0) + 1, false);
