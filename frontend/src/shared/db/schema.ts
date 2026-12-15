import { relations, sql } from 'drizzle-orm'
import {
  pgTable,
  text,
  timestamp,
  boolean,
  index,
  integer,
  doublePrecision,
  date,
  uniqueIndex,
  check,
  foreignKey,
} from 'drizzle-orm/pg-core'

export const user = pgTable('user', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  email: text('email').notNull().unique(),
  emailVerified: boolean('email_verified').default(false).notNull(),
  image: text('image'),
  preferredLocale: text('preferred_locale'),
  twoFactorEnabled: boolean('two_factor_enabled').default(true),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at')
    .defaultNow()
    .$onUpdate(() => /* @__PURE__ */ new Date())
    .notNull(),
})

export const session = pgTable(
  'session',
  {
    id: text('id').primaryKey(),
    expiresAt: timestamp('expires_at').notNull(),
    token: text('token').notNull().unique(),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at')
      .$onUpdate(() => /* @__PURE__ */ new Date())
      .notNull(),
    ipAddress: text('ip_address'),
    userAgent: text('user_agent'),
    userId: text('user_id')
      .notNull()
      .references(() => user.id, { onDelete: 'cascade' }),
    activeOrganizationId: text('active_organization_id'),
  },
  (table) => [index('session_userId_idx').on(table.userId)],
)

export const account = pgTable(
  'account',
  {
    id: text('id').primaryKey(),
    accountId: text('account_id').notNull(),
    providerId: text('provider_id').notNull(),
    userId: text('user_id')
      .notNull()
      .references(() => user.id, { onDelete: 'cascade' }),
    accessToken: text('access_token'),
    refreshToken: text('refresh_token'),
    idToken: text('id_token'),
    accessTokenExpiresAt: timestamp('access_token_expires_at'),
    refreshTokenExpiresAt: timestamp('refresh_token_expires_at'),
    scope: text('scope'),
    password: text('password'),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at')
      .$onUpdate(() => /* @__PURE__ */ new Date())
      .notNull(),
  },
  (table) => [index('account_userId_idx').on(table.userId)],
)

export const verification = pgTable(
  'verification',
  {
    id: text('id').primaryKey(),
    identifier: text('identifier').notNull(),
    value: text('value').notNull(),
    expiresAt: timestamp('expires_at').notNull(),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at')
      .defaultNow()
      .$onUpdate(() => /* @__PURE__ */ new Date())
      .notNull(),
  },
  (table) => [index('verification_identifier_idx').on(table.identifier)],
)

export const twoFactor = pgTable(
  'two_factor',
  {
    id: text('id').primaryKey(),
    secret: text('secret').notNull(),
    backupCodes: text('backup_codes').notNull(),
    userId: text('user_id')
      .notNull()
      .references(() => user.id, { onDelete: 'cascade' }),
    verified: boolean('verified').default(true),
    failedVerificationCount: integer('failed_verification_count')
      .default(0)
      .notNull(),
    lockedUntil: timestamp('locked_until'),
  },
  (table) => [
    index('twoFactor_secret_idx').on(table.secret),
    index('twoFactor_userId_idx').on(table.userId),
  ],
)

export const organization = pgTable('organization', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  slug: text('slug').notNull().unique(),
  logo: text('logo'),
  createdAt: timestamp('created_at').notNull(),
  metadata: text('metadata'),
  kind: text('kind', { enum: ['personal', 'household'] })
    .default('personal')
    .notNull(),
})

export const member = pgTable(
  'member',
  {
    id: text('id').primaryKey(),
    organizationId: text('organization_id')
      .notNull()
      .references(() => organization.id, { onDelete: 'cascade' }),
    userId: text('user_id')
      .notNull()
      .references(() => user.id, { onDelete: 'cascade' }),
    role: text('role').default('member').notNull(),
    createdAt: timestamp('created_at').notNull(),
  },
  (table) => [
    index('member_organization_id_idx').on(table.organizationId),
    uniqueIndex('member_user_id_uidx').on(table.userId),
  ],
)

export const invitation = pgTable(
  'invitation',
  {
    id: text('id').primaryKey(),
    organizationId: text('organization_id')
      .notNull()
      .references(() => organization.id, { onDelete: 'cascade' }),
    email: text('email').notNull(),
    role: text('role'),
    status: text('status').default('pending').notNull(),
    expiresAt: timestamp('expires_at').notNull(),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    inviterId: text('inviter_id')
      .notNull()
      .references(() => user.id, { onDelete: 'cascade' }),
  },
  (table) => [
    index('invitation_organization_id_idx').on(table.organizationId),
    index('invitation_email_idx').on(table.email),
  ],
)

export const recipe = pgTable(
  'recipe',
  {
    id: text('id').primaryKey(),
    organizationId: text('organization_id')
      .notNull()
      .references(() => organization.id, { onDelete: 'cascade' }),
    createdByUserId: text('created_by_user_id').references(() => user.id, {
      onDelete: 'set null',
    }),
    name: text('name').notNull(),
    slots: text('slots').array().notNull(),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at')
      .defaultNow()
      .$onUpdate(() => /* @__PURE__ */ new Date())
      .notNull(),
  },
  (table) => [
    index('recipe_organizationId_idx').on(table.organizationId),
    uniqueIndex('recipe_id_organizationId_uidx').on(
      table.id,
      table.organizationId,
    ),
    check(
      'recipe_slots_check',
      sql`${table.slots} in (ARRAY['lunch'], ARRAY['dinner'], ARRAY['lunch', 'dinner'], ARRAY['dinner', 'lunch'])`,
    ),
  ],
)

export const recipeIngredient = pgTable(
  'recipe_ingredient',
  {
    id: text('id').primaryKey(),
    recipeId: text('recipe_id')
      .notNull()
      .references(() => recipe.id, { onDelete: 'cascade' }),
    name: text('name').notNull(),
    quantity: doublePrecision('quantity'),
    unit: text('unit'),
    position: integer('position').notNull(),
  },
  (table) => [index('recipeIngredient_recipeId_idx').on(table.recipeId)],
)

export const weeklyMenu = pgTable(
  'weekly_menu',
  {
    id: text('id').primaryKey(),
    organizationId: text('organization_id')
      .notNull()
      .references(() => organization.id, { onDelete: 'cascade' }),
    weekStart: date('week_start', { mode: 'string' }).notNull(),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at')
      .defaultNow()
      .$onUpdate(() => new Date())
      .notNull(),
  },
  (table) => [
    uniqueIndex('weeklyMenu_organizationId_weekStart_uidx').on(
      table.organizationId,
      table.weekStart,
    ),
    uniqueIndex('weeklyMenu_id_organizationId_uidx').on(
      table.id,
      table.organizationId,
    ),
  ],
)

export const weeklyMenuDay = pgTable(
  'weekly_menu_day',
  {
    id: text('id').primaryKey(),
    weeklyMenuId: text('weekly_menu_id').notNull(),
    organizationId: text('organization_id').notNull(),
    day: text('day').notNull(),
    context: text('context'),
    scope: text('scope').notNull(),
    lunchRecipeId: text('lunch_recipe_id').references(() => recipe.id, {
      onDelete: 'set null',
    }),
    dinnerRecipeId: text('dinner_recipe_id').references(() => recipe.id, {
      onDelete: 'set null',
    }),
  },
  (table) => [
    uniqueIndex('weeklyMenuDay_menuId_day_uidx').on(
      table.weeklyMenuId,
      table.day,
    ),
    foreignKey({
      name: 'weeklyMenuDay_menuId_organizationId_fk',
      columns: [table.weeklyMenuId, table.organizationId],
      foreignColumns: [weeklyMenu.id, weeklyMenu.organizationId],
    }).onDelete('cascade'),
    foreignKey({
      name: 'weeklyMenuDay_lunchRecipeId_organizationId_fk',
      columns: [table.lunchRecipeId, table.organizationId],
      foreignColumns: [recipe.id, recipe.organizationId],
    }),
    foreignKey({
      name: 'weeklyMenuDay_dinnerRecipeId_organizationId_fk',
      columns: [table.dinnerRecipeId, table.organizationId],
      foreignColumns: [recipe.id, recipe.organizationId],
    }),
    check(
      'weeklyMenuDay_day_check',
      sql`${table.day} in ('Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday')`,
    ),
    check(
      'weeklyMenuDay_context_check',
      sql`${table.context} is null or ${table.context} in ('office', 'eatOut')`,
    ),
    check(
      'weeklyMenuDay_scope_check',
      sql`${table.scope} in ('lunch', 'dinner', 'both', 'none')`,
    ),
  ],
)

export const userRelations = relations(user, ({ many, one }) => ({
  sessions: many(session),
  accounts: many(account),
  twoFactors: many(twoFactor),
  member: one(member),
  invitations: many(invitation),
  createdRecipes: many(recipe),
}))

export const sessionRelations = relations(session, ({ one }) => ({
  user: one(user, {
    fields: [session.userId],
    references: [user.id],
  }),
}))

export const accountRelations = relations(account, ({ one }) => ({
  user: one(user, {
    fields: [account.userId],
    references: [user.id],
  }),
}))

export const twoFactorRelations = relations(twoFactor, ({ one }) => ({
  user: one(user, {
    fields: [twoFactor.userId],
    references: [user.id],
  }),
}))

export const organizationRelations = relations(organization, ({ many }) => ({
  members: many(member),
  invitations: many(invitation),
  recipes: many(recipe),
  weeklyMenus: many(weeklyMenu),
}))

export const memberRelations = relations(member, ({ one }) => ({
  organization: one(organization, {
    fields: [member.organizationId],
    references: [organization.id],
  }),
  user: one(user, {
    fields: [member.userId],
    references: [user.id],
  }),
}))

export const invitationRelations = relations(invitation, ({ one }) => ({
  organization: one(organization, {
    fields: [invitation.organizationId],
    references: [organization.id],
  }),
  inviter: one(user, {
    fields: [invitation.inviterId],
    references: [user.id],
  }),
}))

export const recipeRelations = relations(recipe, ({ one, many }) => ({
  organization: one(organization, {
    fields: [recipe.organizationId],
    references: [organization.id],
  }),
  createdBy: one(user, {
    fields: [recipe.createdByUserId],
    references: [user.id],
  }),
  ingredients: many(recipeIngredient),
}))

export const recipeIngredientRelations = relations(
  recipeIngredient,
  ({ one }) => ({
    recipe: one(recipe, {
      fields: [recipeIngredient.recipeId],
      references: [recipe.id],
    }),
  }),
)

export const weeklyMenuRelations = relations(weeklyMenu, ({ one, many }) => ({
  organization: one(organization, {
    fields: [weeklyMenu.organizationId],
    references: [organization.id],
  }),
  days: many(weeklyMenuDay),
}))

export const weeklyMenuDayRelations = relations(weeklyMenuDay, ({ one }) => ({
  weeklyMenu: one(weeklyMenu, {
    fields: [weeklyMenuDay.weeklyMenuId, weeklyMenuDay.organizationId],
    references: [weeklyMenu.id, weeklyMenu.organizationId],
  }),
}))
