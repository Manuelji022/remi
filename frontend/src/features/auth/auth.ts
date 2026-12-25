import '@tanstack/react-start/server-only'

import { drizzleAdapter } from '@better-auth/drizzle-adapter'
import { betterAuth } from 'better-auth'
import { APIError, createAuthMiddleware } from 'better-auth/api'
import { organization } from 'better-auth/plugins/organization'
import { twoFactor } from 'better-auth/plugins/two-factor'
import { tanstackStartCookies } from 'better-auth/tanstack-start'
import { db, schema } from '#/shared/db'
import { sendOtpEmail, sendResetPasswordEmail } from '#/features/auth/email'
import {
  localizeResetPasswordUrl,
  resolveEmailLocale,
} from '#/features/auth/email-locale'
import { ensurePersonalHousehold } from '#/features/household/store'
import { localeSchema } from '#/shared/i18n/messages'

const baseURL = process.env.BETTER_AUTH_URL
const appName = 'Remi'
const googleClientId = process.env.GOOGLE_CLIENT_ID?.trim()
const googleClientSecret = process.env.GOOGLE_CLIENT_SECRET?.trim()

export const googleSignInEnabled = Boolean(googleClientId && googleClientSecret)

const additionalTrustedOrigins = (process.env.BETTER_AUTH_TRUSTED_ORIGINS ?? '')
  .split(',')
  .map((origin) => origin.trim())
  .filter(Boolean)

const trustedOrigins = [
  baseURL,
  'http://localhost:3001',
  'http://127.0.0.1:3001',
  ...additionalTrustedOrigins,
].filter((origin): origin is string => Boolean(origin))

// Better Auth only logs a `sendOTP` error and answers success.
const undeliveredOtpRequests = new WeakSet<Request>()

export const auth = betterAuth({
  appName,
  trustedOrigins,
  database: drizzleAdapter(db, {
    provider: 'pg',
    schema,
  }),
  user: {
    additionalFields: {
      preferredLocale: {
        type: 'string',
        required: false,
        input: true,
        validator: { input: localeSchema },
      },
    },
  },
  socialProviders:
    googleClientId && googleClientSecret
      ? {
          google: {
            clientId: googleClientId,
            clientSecret: googleClientSecret,
            // Google is authoritative for Gmail and Workspace addresses, not
            // for third-party addresses that may have changed hands since verification.
            mapProfileToUser(profile) {
              return {
                emailVerified:
                  profile.email_verified &&
                  (profile.email.toLowerCase().endsWith('@gmail.com') ||
                    Boolean(profile.hd)),
              }
            },
          },
        }
      : {},
  account: {
    encryptOAuthTokens: true,
    accountLinking: { requireLocalEmailVerified: true },
  },
  emailAndPassword: {
    enabled: true,
    autoSignIn: false,
    minPasswordLength: 8,
    revokeSessionsOnPasswordReset: true,
    sendResetPassword: async ({ user, url }, request) => {
      const locale = resolveEmailLocale(user, request?.headers)
      await sendResetPasswordEmail({
        appName,
        to: user.email,
        locale,
        url: localizeResetPasswordUrl(url, locale),
      })
    },
  },
  databaseHooks: {
    user: {
      create: {
        async before(user) {
          return {
            data: {
              ...user,
              twoFactorEnabled: true,
            },
          }
        },
        async after(user) {
          // Better Auth calls this after commit, so interruption can leave a user without membership.
          await ensurePersonalHousehold(user.id, user.name)
        },
      },
    },
  },
  hooks: {
    after: createAuthMiddleware(async (ctx) => {
      if (ctx.request && undeliveredOtpRequests.has(ctx.request)) {
        throw new APIError('BAD_GATEWAY', { message: 'Code not delivered' })
      }
      if (ctx.path !== '/two-factor/verify-otp') return
      // Only a successful email challenge establishes a verified local email
      // for Better Auth's same-email OAuth account linking.
      const user = ctx.context.newSession?.user
      if (user && !user.emailVerified) {
        await ctx.context.internalAdapter.updateUser(user.id, {
          emailVerified: true,
        })
      }
    }),
  },
  plugins: [
    twoFactor({
      otpOptions: {
        async sendOTP({ user, otp }, ctx) {
          try {
            await sendOtpEmail({
              appName,
              otp,
              to: user.email,
              locale: resolveEmailLocale(
                user,
                ctx?.headers ?? ctx?.request?.headers,
              ),
            })
          } catch (error) {
            if (ctx?.request) undeliveredOtpRequests.add(ctx.request)
            throw error
          }
        },
      },
    }),
    organization({
      allowUserToCreateOrganization: false,
      disableOrganizationDeletion: true,
      schema: {
        organization: {
          additionalFields: {
            kind: {
              type: ['personal', 'household'],
              defaultValue: 'personal',
              input: false,
            },
          },
        },
      },
    }),
    {
      id: 'server-only-organization',
      async onRequest(request, ctx) {
        const basePath = new URL(ctx.baseURL).pathname.replace(/\/+$/, '')
        if (
          new URL(request.url).pathname.startsWith(`${basePath}/organization/`)
        ) {
          return { response: new Response(null, { status: 404 }) }
        }
      },
    },
    tanstackStartCookies(),
  ],
})
