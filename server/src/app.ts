import cors from 'cors'
import express, { type Application, type Request, type Response } from 'express'
import { toNodeHandler } from 'better-auth/node'

import { auth } from './config/better-auth.js'
import { env } from './config/env.js'
import { errorHandler } from './middlewares/errorHandler.js'
import { adminRouter } from './modules/admin/admin.route.js'
import { dashboardRouter } from './modules/dashboard/dashboard.route.js'
import { donorsRouter } from './modules/donors/donors.route.js'
import { donationsRouter } from './modules/donations/donation.route.js'
import { fundingRouter, fundingWebhookRouter } from './modules/funding/funding.route.js'
import { healthRouter } from './modules/health/health.route.js'
import { usersRouter } from './modules/users/users.route.js'

export const createApp = (): Application => {
  const app = express()

  app.use(
    cors({
      origin: env.clientUrl,
      credentials: true,
    })
  )

  app.all(`${env.authBasePath}/*splat`, toNodeHandler(auth))

  app.use('/api/v1/funding/webhooks', fundingWebhookRouter)

  app.use(express.json())

  app.use('/api/v1/users', usersRouter)
  app.use('/api/v1/admin', adminRouter)
  app.use('/api/v1/dashboard', dashboardRouter)
  app.use('/api/v1/funding', fundingRouter)
  app.use('/api/v1/donations', donationsRouter)
  app.use('/api/v1/donors', donorsRouter)

  app.get('/', (_req: Request, res: Response) => {
    res.status(200).json({
      success: true,
      message: 'Blood Donation Platform API is running.',
    })
  })

  app.use('/api/v1/health', healthRouter)

  app.use((_req: Request, res: Response) => {
    res.status(404).json({
      success: false,
      message: 'Route not found.',
    })
  })

  app.use(errorHandler)

  return app
}
