/**
 * Auth Middleware — validate JWT from httpOnly cookie, attach user context
 */
import type { H3Event } from 'h3'
import { verifyAccessToken } from '../utils/auth/jwtManager'

const COOKIE_NAME = 'accessToken'

function parseCookies(cookieHeader: string): Record<string, string> {
  const cookies: Record<string, string> = {}
  for (const part of cookieHeader.split(';')) {
    const idx = part.indexOf('=')
    if (idx === -1) continue
    const key = part.slice(0, idx).trim()
    const val = part.slice(idx + 1).trim()
    cookies[key] = decodeURIComponent(val)
  }
  return cookies
}

export function handleAuthMiddleware(event: H3Event): void {
  try {
    const cookieHeader = (event.node?.req?.headers?.['cookie'] as string) || ''
    if (!cookieHeader) {
      event.context.user = undefined
      return
    }

    const cookies = parseCookies(cookieHeader)
    const token = cookies[COOKIE_NAME]

    if (!token) {
      event.context.user = undefined
      return
    }

    const payload = verifyAccessToken(token)
    event.context.user = {
      id: payload.sub,
      email: payload.email,
      role: payload.role,
    }
  } catch {
    event.context.user = undefined
  }
}

export default defineEventHandler(handleAuthMiddleware)
