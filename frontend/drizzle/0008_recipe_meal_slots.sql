DROP TRIGGER "recipe_slot_assignment_trigger" ON "recipe";--> statement-breakpoint
ALTER TABLE "recipe" DROP CONSTRAINT "recipe_slot_check";--> statement-breakpoint
ALTER TABLE "recipe" RENAME COLUMN "slot" TO "slots";--> statement-breakpoint
ALTER TABLE "recipe" ALTER COLUMN "slots" TYPE text[] USING ARRAY["slots"];--> statement-breakpoint
ALTER TABLE "recipe" ADD CONSTRAINT "recipe_slots_check" CHECK ("recipe"."slots" in (ARRAY['lunch'], ARRAY['dinner'], ARRAY['lunch', 'dinner'], ARRAY['dinner', 'lunch']));--> statement-breakpoint
CREATE OR REPLACE FUNCTION "check_weekly_menu_day_recipe_slots"()
RETURNS trigger
LANGUAGE plpgsql
AS $$
DECLARE
  recipe_slots text[];
BEGIN
  -- The two foreign keys clear their columns separately on deletion.
  IF NEW."lunch_recipe_id" IS NOT NULL AND (
    TG_OP = 'INSERT' OR NEW."lunch_recipe_id" IS DISTINCT FROM OLD."lunch_recipe_id"
  ) THEN
    SELECT "slots" INTO recipe_slots
    FROM "recipe"
    WHERE "id" = NEW."lunch_recipe_id"
    FOR SHARE;

    IF ('lunch' = ANY (recipe_slots)) IS NOT TRUE THEN
      RAISE EXCEPTION 'Lunch recipe must have the lunch slot'
        USING ERRCODE = '23514';
    END IF;
  END IF;

  IF NEW."dinner_recipe_id" IS NOT NULL AND (
    TG_OP = 'INSERT' OR NEW."dinner_recipe_id" IS DISTINCT FROM OLD."dinner_recipe_id"
  ) THEN
    SELECT "slots" INTO recipe_slots
    FROM "recipe"
    WHERE "id" = NEW."dinner_recipe_id"
    FOR SHARE;

    IF ('dinner' = ANY (recipe_slots)) IS NOT TRUE THEN
      RAISE EXCEPTION 'Dinner recipe must have the dinner slot'
        USING ERRCODE = '23514';
    END IF;
  END IF;

  RETURN NEW;
END;
$$;
--> statement-breakpoint
CREATE OR REPLACE FUNCTION "prevent_recipe_slot_change_when_assigned"()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  IF NEW."slots" IS DISTINCT FROM OLD."slots" AND EXISTS (
    SELECT 1
    FROM "weekly_menu_day"
    WHERE ("lunch_recipe_id" = OLD."id" AND NOT ('lunch' = ANY (NEW."slots")))
       OR ("dinner_recipe_id" = OLD."id" AND NOT ('dinner' = ANY (NEW."slots")))
  ) THEN
    RAISE EXCEPTION 'Recipe slot cannot change while assigned to a different meal';
  END IF;

  RETURN NEW;
END;
$$;
--> statement-breakpoint
CREATE TRIGGER "recipe_slot_assignment_trigger"
BEFORE UPDATE OF "slots" ON "recipe"
FOR EACH ROW
EXECUTE FUNCTION "prevent_recipe_slot_change_when_assigned"();
