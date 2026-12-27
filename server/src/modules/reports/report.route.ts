import { Router } from 'express'

import { authenticate } from '../../middlewares/authenticate.js'
import {
  handleCreateReport,
  handleListReports,
  handleUpdateReportStatus,
} from './report.controller.js'

export const reportsRouter = Router()
export const adminReportsRouter = Router()

reportsRouter.post('/', authenticate, handleCreateReport)

adminReportsRouter.get('/', authenticate, handleListReports)
adminReportsRouter.patch(
  '/:id/status',
  authenticate,
  handleUpdateReportStatus,
)
