import { EmailLanguageMenuGroup } from './EmailLanguageMenuGroup'
import { LanguageLink } from './LanguageLink'
import {
  useLoaderData,
  useNavigate,
  useRouterState,
} from '@tanstack/react-router'
import { Button, Menu, MenuDivider, MenuItem } from '#/components/primitives'
import { getLocalizedPath, useI18n } from '#/shared/i18n'
import type { Locale } from '#/shared/i18n'
import { authClient } from '#/features/auth/auth-client'
import { useSignOut } from '#/features/auth/use-sign-out'
import { isPlannerPath } from '#/features/weekly-menu/planner-path'

type SessionUser = NonNullable<
  ReturnType<typeof authClient.useSession>['data']
>['user']

/** The header's right side: language, then the account controls. */
export function HeaderAuth({
  pathname,
  locale,
  isLanding,
}: {
  pathname: string
  locale: Locale
  isLanding: boolean
}) {
  const { t } = useI18n()
  const requiresSignIn = useRouterState({
    select: (s) =>
      s.matches.some(
        (m) =>
          typeof m.context === 'object' && 'authenticatedUser' in m.context,
      ),
  })
  const { data: session, isPending } = authClient.useSession()
  // Until the session arrives, a session cookie stands in for it, so the
  // server draws the signed-in shape and nothing moves when it lands.
  const { hasSessionCookie } = useLoaderData({ from: '__root__' })
  const looksSignedIn = isPending ? hasSessionCookie : Boolean(session)
  const reservesAvatar = isPending && (requiresSignIn || hasSessionCookie)

  return (
    <div
      aria-busy={isPending}
      className="header-auth"
      data-pending={reservesAvatar ? 'avatar' : undefined}
    >
      <LanguageLink />
      {looksSignedIn && !isPlannerPath(pathname) ? (
        <Button
          className="header-planner"
          locale={locale}
          nav
          to="/weekly-menu-planner"
        >
          {t('nav.weeklyMenu')}
        </Button>
      ) : null}
      {isPending ? null : session ? (
        <AccountMenu user={session.user} />
      ) : (
        <SignedOutActions isLanding={isLanding} locale={locale} />
      )}
    </div>
  )
}

function AccountMenu({ user }: { user: SessionUser }) {
  const { locale, t } = useI18n()
  const navigate = useNavigate()
  const signOut = useSignOut()

  return (
    <Menu
      identity={{ name: user.name, detail: user.email }}
      label={t('nav.account')}
      trigger={(props) => (
        <button
          {...props}
          aria-label={t('nav.accountNamed', { name: user.name })}
          className="header-avatar"
          type="button"
        >
          <span aria-hidden="true" className="header-avatar-face">
            {Array.from(user.name.trim())[0]?.toUpperCase()}
          </span>
        </button>
      )}
      wide
    >
      <MenuItem
        icon="home"
        onSelect={() =>
          void navigate({ to: getLocalizedPath('/household', locale) })
        }
      >
        {t('nav.household')}
      </MenuItem>
      <MenuDivider />
      <EmailLanguageMenuGroup preferredLocale={user.preferredLocale} />
      <MenuDivider />
      <MenuItem icon="log-out" onSelect={() => void signOut()}>
        {t('auth.logout')}
      </MenuItem>
    </Menu>
  )
}

/** The landing asks only to log in; other pages also offer sign up. */
function SignedOutActions({
  isLanding,
  locale,
}: {
  isLanding: boolean
  locale: Locale
}) {
  const { t } = useI18n()

  return (
    <>
      <Button
        className="header-login"
        locale={locale}
        nav
        to="/login"
        variant="ghost"
      >
        {t(isLanding ? 'landing.navLogin' : 'auth.login')}
      </Button>
      {isLanding ? null : (
        <Button className="header-signup" locale={locale} nav to="/signup">
          {t('auth.signup')}
        </Button>
      )}
    </>
  )
}
