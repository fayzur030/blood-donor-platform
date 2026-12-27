import cors from 'cors'
import express, { type Application, type Request, type Response } from 'express'
import { toNodeHandler } from 'better-auth/node'

import { auth } from './config/better-auth.js'
import { chatbotRouter } from './modules/chatbot/chatbot.route.js'
import { connectDatabase } from './config/database.js'
import { env } from './config/env.js'
import { errorHandler } from './middlewares/errorHandler.js'
import { adminRouter } from './modules/admin/admin.route.js'
import { dashboardRouter } from './modules/dashboard/dashboard.route.js'
import { donorsRouter } from './modules/donors/donors.route.js'
import { donationsRouter } from './modules/donations/donation.route.js'
import { fundingRouter, fundingWebhookRouter } from './modules/funding/funding.route.js'
import { healthRouter } from './modules/health/health.route.js'
import { notificationsRouter } from './modules/notifications/notification.route.js'
import {
  adminReportsRouter,
  reportsRouter,
} from './modules/reports/report.route.js'
import { usersRouter } from './modules/users/users.route.js'

export const createApp = (): Application => {
  const app = express()

  // Vercel forwards requests through one trusted proxy hop. Trust only that hop
  // so clients cannot spoof X-Forwarded-For with trust proxy = true.
  app.set('trust proxy', process.env.VERCEL === '1' ? 1 : false)

  const allowedOrigins = new Set(env.allowedOrigins)

  app.use(
    cors({
      origin(origin, callback) {
        if (!origin || allowedOrigins.has(origin)) {
          callback(null, true)
          return
        }

        callback(null, false)
      },
      credentials: true,
      methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
      allowedHeaders: [
        'Content-Type',
        'Authorization',
        'Cookie',
        'X-Requested-With',
        'Accept',
      ],
      optionsSuccessStatus: 204,
    })
  )

  app.use(async (_req: Request, _res: Response, next) => {
    try {
      await connectDatabase()
      next()
    } catch (error) {
      next(error)
    }
  })

  app.all(`${env.authBasePath}/*splat`, toNodeHandler(auth))

  app.use('/api/v1/funding/webhook', fundingWebhookRouter)

  app.use(express.json())

  app.use('/api/v1/users', usersRouter)
  app.use('/api/v1/admin', adminRouter)
  app.use('/api/v1/dashboard', dashboardRouter)
  app.use('/api/v1/funding', fundingRouter)
  app.use('/api/v1/donations', donationsRouter)
  app.use('/api/v1/donors', donorsRouter)
  app.use('/api/v1/chatbot', chatbotRouter)
  app.use('/api/v1/notifications', notificationsRouter)
  app.use('/api/v1/reports', reportsRouter)
  app.use('/api/v1/admin/reports', adminReportsRouter)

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

export default createApp()
