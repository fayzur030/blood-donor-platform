import type { Request, Response } from 'express'

import type { AuthenticatedUser } from '../../middlewares/authenticate.js'
import type { ReportQuery } from '../../types/report.types.js'
import {
  createReport,
  listReports,
  ReportServiceError,
  updateReportStatus,
} from './report.service.js'

function getViewer(res: Response): AuthenticatedUser | null {
  const viewer = res.locals.authUser as AuthenticatedUser | undefined

  if (!viewer) {
    res.status(401).json({
      success: false,
      message: 'Authentication is required.',
    })
    return null
  }

  return viewer
}

function sendReportError(
  res: Response,
  error: unknown,
  fallbackMessage: string
) {
  if (error instanceof ReportServiceError) {
    return res.status(error.statusCode).json({
      success: false,
      message: error.message,
      ...(error.fieldErrors ? { errors: error.fieldErrors } : {}),
    })
  }

  return res.status(500).json({
    success: false,
    message: fallbackMessage,
  })
}

export async function handleCreateReport(req: Request, res: Response) {
  try {
    const viewer = getViewer(res)
    if (!viewer) return

    const report = await createReport(viewer, req.body)

    return res.status(201).json({
      success: true,
      message: 'Report submitted successfully.',
      data: { report },
    })
  } catch (error) {
    return sendReportError(
      res,
      error,
      'Report could not be submitted. Please try again.'
    )
  }
}

export async function handleListReports(req: Request, res: Response) {
  try {
    const viewer = getViewer(res)
    if (!viewer) return

    const result = await listReports(viewer, req.query as ReportQuery)

    return res.status(200).json({
      success: true,
      data: result,
    })
  } catch (error) {
    return sendReportError(
      res,
      error,
      'Reports could not be loaded. Please try again.'
    )
  }
}

export async function handleUpdateReportStatus(req: Request, res: Response) {
  try {
    const viewer = getViewer(res)
    if (!viewer) return

    const report = await updateReportStatus(
      viewer,
      req.params.id,
      req.body
    )

    return res.status(200).json({
      success: true,
      message: 'Report status updated successfully.',
      data: { report },
    })
  } catch (error) {
    return sendReportError(
      res,
      error,
      'Report status could not be updated. Please try again.'
    )
  }
}
