import { definePlugin } from 'nitro'
import { shutdownAnalytics } from './server'

export default definePlugin((app) => {
  app.hooks.hook('close', shutdownAnalytics)
})
