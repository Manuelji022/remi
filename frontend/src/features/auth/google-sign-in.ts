import { createServerFn } from '@tanstack/react-start'
import { z } from 'zod'
import { googleSignInEnabled } from '#/features/auth/auth'

export const loadGoogleSignInAvailability = createServerFn({
  method: 'GET',
}).handler(() => googleSignInEnabled)

export const googleSignInSearch = z.object({
  error: z.string().optional().catch(undefined),
})
