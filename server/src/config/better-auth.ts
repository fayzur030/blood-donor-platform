import { mongodbAdapter } from '@better-auth/mongo-adapter'
import { betterAuth } from 'better-auth'
import { jwt } from 'better-auth/plugins'

import { authDatabase } from './database.js'
import { env } from './env.js'

const clientOrigin = new URL(env.clientUrl)
const authOrigin = new URL(env.betterAuthUrl)
const usesCrossSiteHttps =
  clientOrigin.protocol === 'https:' &&
  authOrigin.protocol === 'https:' &&
  clientOrigin.origin !== authOrigin.origin

export const auth = betterAuth({
  appName: 'Blood Donation Platform',
  baseURL: env.betterAuthUrl,
  basePath: env.authBasePath,
  secret: env.betterAuthSecret,
  trustedOrigins: env.allowedOrigins,
  advanced: {
    defaultCookieAttributes: {
      sameSite: usesCrossSiteHttps ? 'none' : 'lax',
      secure: authOrigin.protocol === 'https:' || env.nodeEnv === 'production',
      httpOnly: true,
    },
  },
  database: mongodbAdapter(authDatabase),
  emailAndPassword: {
    enabled: true,
    autoSignIn: false,
  },
  plugins: [jwt()],
})
