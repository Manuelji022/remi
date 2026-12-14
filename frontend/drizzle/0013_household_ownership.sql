-- Repeat the 0012 backfill for users created since without a membership.
WITH users_without_membership AS (
	SELECT u.id AS user_id, u.name, gen_random_uuid()::text AS organization_id
	FROM "user" AS u
	WHERE NOT EXISTS (SELECT 1 FROM "member" AS m WHERE m.user_id = u.id)
), personal_organizations AS (
	INSERT INTO "organization" (id, name, slug, kind, created_at)
	SELECT organization_id, name, organization_id, 'personal', now()
	FROM users_without_membership
	RETURNING id
)
INSERT INTO "member" (id, organization_id, user_id, role, created_at)
SELECT gen_random_uuid()::text, o.id, u.user_id, 'owner', now()
FROM users_without_membership AS u
JOIN personal_organizations AS o ON o.id = u.organization_id;--> statement-breakpoint
ALTER TABLE "recipe" ADD COLUMN "organization_id" text;--> statement-breakpoint
ALTER TABLE "recipe" ADD COLUMN "created_by_user_id" text;--> statement-breakpoint
ALTER TABLE "weekly_menu" ADD COLUMN "organization_id" text;--> statement-breakpoint
ALTER TABLE "weekly_menu_day" ADD COLUMN "organization_id" text;--> statement-breakpoint
UPDATE "recipe" AS r
SET "organization_id" = m."organization_id", "created_by_user_id" = r."user_id"
FROM "member" AS m WHERE m."user_id" = r."user_id";--> statement-breakpoint
UPDATE "weekly_menu" AS w
SET "organization_id" = m."organization_id"
FROM "member" AS m WHERE m."user_id" = w."user_id";--> statement-breakpoint
UPDATE "weekly_menu_day" AS d
SET "organization_id" = m."organization_id"
FROM "member" AS m WHERE m."user_id" = d."user_id";--> statement-breakpoint
-- Abort the transaction if a row's former owner lacks a membership.
ALTER TABLE "recipe" ALTER COLUMN "organization_id" SET NOT NULL;--> statement-breakpoint
ALTER TABLE "weekly_menu" ALTER COLUMN "organization_id" SET NOT NULL;--> statement-breakpoint
ALTER TABLE "weekly_menu_day" ALTER COLUMN "organization_id" SET NOT NULL;--> statement-breakpoint
ALTER TABLE "recipe" DROP CONSTRAINT "recipe_user_id_user_id_fk";
--> statement-breakpoint
ALTER TABLE "weekly_menu" DROP CONSTRAINT "weekly_menu_user_id_user_id_fk";
--> statement-breakpoint
ALTER TABLE "weekly_menu_day" DROP CONSTRAINT "weeklyMenuDay_menuId_userId_fk";
--> statement-breakpoint
ALTER TABLE "weekly_menu_day" DROP CONSTRAINT "weeklyMenuDay_lunchRecipeId_userId_fk";
--> statement-breakpoint
ALTER TABLE "weekly_menu_day" DROP CONSTRAINT "weeklyMenuDay_dinnerRecipeId_userId_fk";
--> statement-breakpoint
DROP INDEX "recipe_userId_idx";--> statement-breakpoint
DROP INDEX "recipe_id_userId_uidx";--> statement-breakpoint
DROP INDEX "weeklyMenu_userId_weekStart_uidx";--> statement-breakpoint
DROP INDEX "weeklyMenu_id_userId_uidx";--> statement-breakpoint
CREATE INDEX "recipe_organizationId_idx" ON "recipe" USING btree ("organization_id");--> statement-breakpoint
CREATE UNIQUE INDEX "recipe_id_organizationId_uidx" ON "recipe" USING btree ("id","organization_id");--> statement-breakpoint
CREATE UNIQUE INDEX "weeklyMenu_organizationId_weekStart_uidx" ON "weekly_menu" USING btree ("organization_id","week_start");--> statement-breakpoint
CREATE UNIQUE INDEX "weeklyMenu_id_organizationId_uidx" ON "weekly_menu" USING btree ("id","organization_id");--> statement-breakpoint
ALTER TABLE "recipe" ADD CONSTRAINT "recipe_organization_id_organization_id_fk" FOREIGN KEY ("organization_id") REFERENCES "public"."organization"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "recipe" ADD CONSTRAINT "recipe_created_by_user_id_user_id_fk" FOREIGN KEY ("created_by_user_id") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "weekly_menu" ADD CONSTRAINT "weekly_menu_organization_id_organization_id_fk" FOREIGN KEY ("organization_id") REFERENCES "public"."organization"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "weekly_menu_day" ADD CONSTRAINT "weeklyMenuDay_menuId_organizationId_fk" FOREIGN KEY ("weekly_menu_id","organization_id") REFERENCES "public"."weekly_menu"("id","organization_id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "weekly_menu_day" ADD CONSTRAINT "weeklyMenuDay_lunchRecipeId_organizationId_fk" FOREIGN KEY ("lunch_recipe_id","organization_id") REFERENCES "public"."recipe"("id","organization_id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "weekly_menu_day" ADD CONSTRAINT "weeklyMenuDay_dinnerRecipeId_organizationId_fk" FOREIGN KEY ("dinner_recipe_id","organization_id") REFERENCES "public"."recipe"("id","organization_id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "recipe" DROP COLUMN "user_id";--> statement-breakpoint
ALTER TABLE "weekly_menu" DROP COLUMN "user_id";--> statement-breakpoint
ALTER TABLE "weekly_menu_day" DROP COLUMN "user_id";
