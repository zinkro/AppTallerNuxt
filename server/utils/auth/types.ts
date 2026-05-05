/**
 * Auth types for Phase 5 authentication
 */

export type Role = 'technician' | 'supervisor' | 'admin'

export type Permission =
  | 'submit.ingreso'
  | 'submit.control'
  | 'submit.entrega'
  | 'submit.cierre'
  | 'view.admin'
  | 'view.dashboard'
  | 'manage.users'

export interface JWTPayload {
  sub: string
  email: string
  role: Role
  type: 'access' | 'refresh'
  iat: number
  exp: number
}

export interface User {
  id: string
  email: string
  name: string
  role: Role
  createdAt: Date
  updatedAt: Date
}

export interface Session {
  user: User
  accessToken: string
  refreshToken: string
}

export interface RefreshTokenRecord {
  id: string
  userId: string
  tokenHash: string
  expiresAt: Date
  usedAt: Date | null
  createdAt: Date
}

export type PermissionMatrix = {
  [formType: string]: {
    technician: boolean
    supervisor: boolean
    admin: boolean
  }
}

export interface RouteAccess {
  pattern: RegExp
  allowedRoles: Role[]
}
