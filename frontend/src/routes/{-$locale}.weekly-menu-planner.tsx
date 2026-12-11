import { createFileRoute } from '@tanstack/react-router'
import { z } from 'zod'
import { AuthenticatedSession } from '#/features/auth/components/AuthenticatedSession'
import {
  privateSessionHeaders,
  requireAuthenticatedUser,
} from '#/features/auth/require-authenticated-user'
import { PlannerSkeleton } from '#/features/weekly-menu/components/PlannerSkeleton'
import { WeeklyMenuPlanner } from '#/features/weekly-menu/pages/WeeklyMenuPlanner'

// Loose, so the other params the planner reads (`mock`) stay in the address.
const searchSchema = z.looseObject({
  generate: z.literal('first').optional().catch(undefined),
})

export const Route = createFileRoute('/{-$locale}/weekly-menu-planner')({
  validateSearch: searchSchema,
  preloadStaleTime: 0,
  beforeLoad: ({ params }) => requireAuthenticatedUser(params.locale),
  headers: () => privateSessionHeaders,
  component: WeeklyMenuPlannerRoute,
})

function WeeklyMenuPlannerRoute() {
  const { authenticatedUser } = Route.useRouteContext()
  return (
    <AuthenticatedSession
      user={authenticatedUser}
      pending={<PlannerSkeleton />}
    >
      <WeeklyMenuPlanner userId={authenticatedUser.id} />
    </AuthenticatedSession>
  )
}
