import '@tanstack/react-start/server-only'

import { Resend } from 'resend'
import { HOUSEHOLD_INVITATION_DAYS } from '#/features/household/household'
import type { Locale } from '#/shared/i18n/messages'

type EmailCopy = {
  otpSubject: (appName: string) => string
  otpText: (appName: string, otp: string) => string
  otpHeading: string
  otpExpiryIntro: string
  otpExpiryDuration: string
  ignore: string
  resetSubject: (appName: string) => string
  resetText: (url: string) => string
  resetHeading: string
  resetButton: string
  invitationSubject: (inviter: string, household: string) => string
  invitationHeading: (inviter: string, household: string) => string
  invitationButton: string
  invitationExpiry: string
}

const emailCopy: Record<Locale, EmailCopy> = {
  en: {
    otpSubject: (appName) => `${appName} verification code`,
    otpText: (appName, otp) =>
      `Your ${appName} verification code is ${otp}. It expires in 3 minutes. If you did not request this code, you can ignore this email.`,
    otpHeading: 'Your verification code',
    otpExpiryIntro: 'This code expires in',
    otpExpiryDuration: '3 minutes',
    ignore: 'If you did not request this, you can safely ignore this email.',
    resetSubject: (appName) => `${appName} - Reset your password`,
    resetText: (url) =>
      `Click the following link to reset your password: ${url}\n\nIf you did not request this, you can safely ignore it.`,
    resetHeading: 'Click below to reset your password.',
    resetButton: 'Reset password',
    invitationSubject: (inviter, household) =>
      `${inviter} invited you to ${household}`,
    invitationHeading: (inviter, household) =>
      `${inviter} invited you to join the household ${household}.`,
    invitationButton: 'View invitation',
    invitationExpiry: `This invitation expires in ${HOUSEHOLD_INVITATION_DAYS} days.`,
  },
  es: {
    otpSubject: (appName) => `${appName} - Código de verificación`,
    otpText: (appName, otp) =>
      `Tu código de verificación de ${appName} es ${otp}. Caduca en 3 minutos. Si no has solicitado este código, puedes ignorar este correo.`,
    otpHeading: 'Tu código de verificación',
    otpExpiryIntro: 'Este código caduca en',
    otpExpiryDuration: '3 minutos',
    ignore: 'Si no lo has solicitado, puedes ignorar este correo.',
    resetSubject: (appName) => `${appName} - Restablece tu contraseña`,
    resetText: (url) =>
      `Haz clic en el siguiente enlace para restablecer tu contraseña: ${url}\n\nSi no lo has solicitado, puedes ignorar este correo.`,
    resetHeading: 'Haz clic abajo para restablecer tu contraseña.',
    resetButton: 'Restablecer contraseña',
    invitationSubject: (inviter, household) =>
      `${inviter} te ha invitado a ${household}`,
    invitationHeading: (inviter, household) =>
      `${inviter} te ha invitado a unirte al hogar ${household}.`,
    invitationButton: 'Ver invitación',
    invitationExpiry: `Esta invitación caduca en ${HOUSEHOLD_INVITATION_DAYS} días.`,
  },
}

const resendApiKey = process.env.RESEND_API_KEY
const otpEmailFrom = process.env.OTP_EMAIL_FROM

const resend = resendApiKey ? new Resend(resendApiKey) : null

function escapeHtml(value: string) {
  return value.replace(/[&<>"']/g, (character) => {
    const entities: Record<string, string> = {
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#39;',
    }
    return entities[character] ?? character
  })
}

function getEmailLayout({
  appName,
  content,
  locale,
}: {
  appName: string
  content: string
  locale: Locale
}) {
  return `<!DOCTYPE html>
<html lang="${locale}">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
</head>
<body style="margin:0;padding:0;background-color:#f5f5f7;color:#1d1d1f;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color:#f5f5f7;">
    <tr>
      <td align="center" style="padding:48px 16px;">
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:400px;background-color:#ffffff;border:1px solid rgba(29,29,31,0.08);border-radius:16px;box-shadow:0 1px 2px rgba(29,29,31,0.04),0 4px 16px rgba(29,29,31,0.04);">
          <tr>
            <td style="padding:32px 24px;text-align:center;">
              <h1 style="margin:0 0 16px;font-size:22px;font-weight:600;line-height:1.2;letter-spacing:-0.01em;color:#1d1d1f;">${escapeHtml(appName)}</h1>
              ${content}
            </td>
          </tr>
        </table>
        <p style="margin:24px 0 0;font-size:13px;line-height:1.35;color:#6e6e73;">&copy; ${new Date().getFullYear()} ${escapeHtml(appName)}</p>
      </td>
    </tr>
  </table>
</body>
</html>`
}

function getOtpEmailHtml({
  appName,
  otp,
  locale,
}: {
  appName: string
  otp: string
  locale: Locale
}) {
  const copy = emailCopy[locale]
  return getEmailLayout({
    appName,
    locale,
    content: `<p style="margin:0 0 24px;font-size:15px;line-height:1.4;color:#6e6e73;">${escapeHtml(copy.otpHeading)}</p>
              <div style="display:inline-block;padding:16px 24px;border:1px solid #d2d2d7;border-radius:12px;background:#f5f5f7;font-size:32px;font-weight:700;letter-spacing:0.15em;color:#1d1d1f;font-variant-numeric:tabular-nums;">${escapeHtml(otp)}</div>
              <p style="margin:24px 0 0;font-size:13px;line-height:1.4;color:#6e6e73;">${escapeHtml(copy.otpExpiryIntro)} <strong style="color:#1d1d1f;">${escapeHtml(copy.otpExpiryDuration)}</strong>. ${escapeHtml(copy.ignore)}</p>`,
  })
}

function getResetPasswordEmailHtml({
  appName,
  url,
  locale,
}: {
  appName: string
  url: string
  locale: Locale
}) {
  const copy = emailCopy[locale]
  return getEmailLayout({
    appName,
    locale,
    content: `<p style="margin:0 0 24px;font-size:15px;line-height:1.4;color:#6e6e73;">${escapeHtml(copy.resetHeading)}</p>
              <a href="${escapeHtml(url)}" style="display:inline-block;padding:12px 20px;border-radius:12px;background:#0071e3;color:#ffffff;text-decoration:none;font-size:15px;font-weight:600;line-height:1.4;">${escapeHtml(copy.resetButton)}</a>
              <p style="margin:24px 0 0;font-size:13px;line-height:1.4;color:#6e6e73;">${escapeHtml(copy.ignore)}</p>`,
  })
}

export async function sendOtpEmail({
  appName,
  otp,
  to,
  locale,
}: {
  appName: string
  otp: string
  to: string
  locale: Locale
}) {
  if (!resend || !otpEmailFrom) {
    throw new Error('Missing RESEND_API_KEY or OTP_EMAIL_FROM')
  }

  await resend.emails.send({
    from: otpEmailFrom,
    to,
    subject: emailCopy[locale].otpSubject(appName),
    text: emailCopy[locale].otpText(appName, otp),
    html: getOtpEmailHtml({ appName, otp, locale }),
  })
}

export async function sendResetPasswordEmail({
  appName,
  to,
  url,
  locale,
}: {
  appName: string
  to: string
  url: string
  locale: Locale
}) {
  if (!resend || !otpEmailFrom) {
    throw new Error('Missing RESEND_API_KEY or OTP_EMAIL_FROM')
  }

  await resend.emails.send({
    from: otpEmailFrom,
    to,
    subject: emailCopy[locale].resetSubject(appName),
    text: emailCopy[locale].resetText(url),
    html: getResetPasswordEmailHtml({ appName, url, locale }),
  })
}

const INVITER_NAME_MAX = 60

// Names are user input that goes to any address: one line, without the
// invisible and direction-changing characters that can disguise text.
function plainName(value: string) {
  return value
    .replace(/\s+/g, ' ')
    .replace(/[\p{Cc}\p{Cf}\p{Default_Ignorable_Code_Point}]/gu, '')
    .trim()
}

/** Unlike the senders above, reports a delivery error to the caller. */
export async function sendHouseholdInvitationEmail({
  appName,
  to,
  url,
  locale,
  inviterName,
  householdName,
}: {
  appName: string
  to: string
  url: string
  locale: Locale
  inviterName: string
  householdName: string
}) {
  if (!resend || !otpEmailFrom) {
    throw new Error('Missing RESEND_API_KEY or OTP_EMAIL_FROM')
  }

  const copy = emailCopy[locale]
  // By code point, so the cut does not split a character.
  const inviter = Array.from(plainName(inviterName))
    .slice(0, INVITER_NAME_MAX)
    .join('')
  const household = plainName(householdName)
  const heading = copy.invitationHeading(inviter, household)

  const { error } = await resend.emails.send({
    from: otpEmailFrom,
    to,
    subject: copy.invitationSubject(inviter, household),
    text: `${heading}\n\n${url}\n\n${copy.invitationExpiry} ${copy.ignore}`,
    html: getEmailLayout({
      appName,
      locale,
      content: `<p style="margin:0 0 24px;font-size:15px;line-height:1.4;color:#6e6e73;">${escapeHtml(heading)}</p>
              <a href="${escapeHtml(url)}" style="display:inline-block;padding:12px 20px;border-radius:12px;background:#0071e3;color:#ffffff;text-decoration:none;font-size:15px;font-weight:600;line-height:1.4;">${escapeHtml(copy.invitationButton)}</a>
              <p style="margin:24px 0 0;font-size:13px;line-height:1.4;color:#6e6e73;">${escapeHtml(copy.invitationExpiry)} ${escapeHtml(copy.ignore)}</p>`,
    }),
  })
  if (error) throw new Error(`Invitation email failed: ${error.message}`)
}
