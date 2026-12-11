ALTER TABLE "evaluation" ADD COLUMN "seq" integer;--> statement-breakpoint
UPDATE "evaluation" e SET "seq" = n.rn FROM (SELECT "id", row_number() OVER (PARTITION BY "user_id" ORDER BY "created_at", "row_index" NULLS FIRST, "id") AS rn FROM "evaluation") n WHERE e."id" = n."id";--> statement-breakpoint
ALTER TABLE "evaluation" ALTER COLUMN "seq" SET NOT NULL;--> statement-breakpoint
ALTER TABLE "evaluation" ADD COLUMN "started_at" timestamp with time zone;
