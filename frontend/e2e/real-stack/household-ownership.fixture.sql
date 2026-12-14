INSERT INTO "user" (id, name, email, email_verified) VALUES
  ('legacy-owner', 'Legacy Owner', 'legacy-owner@example.invalid', true),
  ('missing-membership', 'Missing Membership', 'missing-membership@example.invalid', true);
INSERT INTO organization (id, name, slug, kind, created_at)
  VALUES ('legacy-household', 'Legacy Owner', 'legacy-household', 'personal', now());
INSERT INTO member (id, user_id, organization_id, role, created_at)
  VALUES ('legacy-member', 'legacy-owner', 'legacy-household', 'owner', now());
INSERT INTO recipe (id, user_id, name, slots) VALUES
  ('legacy-recipe', 'legacy-owner', 'Legacy lunch', ARRAY['lunch']),
  ('repaired-recipe', 'missing-membership', 'Repaired lunch', ARRAY['lunch']);
INSERT INTO recipe_ingredient (id, recipe_id, name, quantity, unit, position)
  VALUES ('legacy-ingredient', 'legacy-recipe', 'Rice', 200, 'g', 0);
INSERT INTO weekly_menu (id, user_id, week_start)
  VALUES ('legacy-week', 'legacy-owner', '2026-09-28');
INSERT INTO weekly_menu_day (id, weekly_menu_id, user_id, day, scope, lunch_recipe_id)
  SELECT 'legacy-' || day, 'legacy-week', 'legacy-owner', day, 'both', 'legacy-recipe'
  FROM unnest(ARRAY['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']) AS day;
INSERT INTO weekly_menu (id, user_id, week_start)
  VALUES ('repaired-week', 'missing-membership', '2026-09-28');
INSERT INTO weekly_menu_day (id, weekly_menu_id, user_id, day, scope, lunch_recipe_id)
  SELECT 'repaired-' || day, 'repaired-week', 'missing-membership', day, 'both', 'repaired-recipe'
  FROM unnest(ARRAY['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']) AS day;
