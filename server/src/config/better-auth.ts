import { mongodbAdapter } from '@better-auth/mongo-adapter'
import { betterAuth } from 'better-auth'
import { jwt } from 'better-auth/plugins'

import { authDatabase } from './database.js'
import { env } from './env.js'

export const auth = betterAuth({
  appName: 'Blood Donation Platform',
  baseURL: env.betterAuthUrl,
  basePath: env.authBasePath,
  secret: env.betterAuthSecret,
  trustedOrigins: [env.clientUrl],
  advanced: {
    defaultCookieAttributes: {
      sameSite: env.nodeEnv === "production" ? "none" : "lax",
      secure: env.nodeEnv === "production",
    },
  },
  database: mongodbAdapter(authDatabase),
  emailAndPassword: {
    enabled: true,
    autoSignIn: false,
  },
  plugins: [jwt()],
})
