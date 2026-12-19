import express from 'express'

import { createApp } from './app.js'
import { connectDatabase } from './config/database.js'

await connectDatabase()

const app = express()
app.use(createApp())

export default app
