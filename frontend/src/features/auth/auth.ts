import '@tanstack/react-start/server-only'

import { drizzleAdapter } from '@better-auth/drizzle-adapter'
import { betterAuth } from 'better-auth'
import { twoFactor } from 'better-auth/plugins/two-factor'
import { tanstackStartCookies } from 'better-auth/tanstack-start'
import { db, schema } from '#/shared/db'
import { sendOtpEmail, sendResetPasswordEmail } from '#/features/auth/email'
import {
  localizeResetPasswordUrl,
  resolveEmailLocale,
} from '#/features/auth/email-locale'
import { localeSchema } from '#/shared/i18n/messages'

const baseURL = process.env.BETTER_AUTH_URL
const appName = 'Remi'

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
  emailAndPassword: {
    enabled: true,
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
      },
    },
  },
  plugins: [
    twoFactor({
      otpOptions: {
        async sendOTP({ user, otp }, ctx) {
          await sendOtpEmail({
            appName,
            otp,
            to: user.email,
            locale: resolveEmailLocale(
              user,
              ctx?.headers ?? ctx?.request?.headers,
            ),
          })
        },
      },
    }),
    tanstackStartCookies(),
  ],
})
