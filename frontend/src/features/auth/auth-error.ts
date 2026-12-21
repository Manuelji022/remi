import type { MessageKey } from '#/shared/i18n'

const ERROR_KEYS = new Map<string, MessageKey>([
  ['INVALID_TWO_FACTOR_COOKIE', 'auth.twoFactorSessionError'],
  ['INVALID_CODE', 'auth.otpInvalidError'],
  ['OTP_HAS_EXPIRED', 'auth.otpExpiredError'],
  ['TOO_MANY_ATTEMPTS_REQUEST_NEW_CODE', 'auth.otpAttemptsError'],
  ['ACCOUNT_TEMPORARILY_LOCKED', 'auth.accountLockedError'],
  ['USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL', 'auth.emailTakenError'],
  ['INVALID_EMAIL', 'auth.invalidEmailError'],
  ['PASSWORD_TOO_SHORT', 'auth.passwordShortError'],
  ['PASSWORD_TOO_LONG', 'auth.passwordLongError'],
  ['INVALID_TOKEN', 'auth.resetPasswordInvalidToken'],
])

/** The server's message is English only, so pages show one of ours instead. */
export function authErrorKey(
  error: { code?: string; status: number },
  fallback: MessageKey,
): MessageKey {
  const key = ERROR_KEYS.get(error.code ?? '')
  if (key) return key
  // Better Auth's rate limiter answers with a status and no code.
  return error.status === 429 ? 'auth.tooManyRequestsError' : fallback
}
