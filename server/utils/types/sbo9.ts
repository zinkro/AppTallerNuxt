/**
 * Phase 3.0 — Shared Types for SBO9 API integration
 */

// ─── Error Code union ─────────────────────────────────────────────────────────

export type SBO9ErrorCode =
  | 'NOT_FOUND'
  | 'RETRY_EXHAUSTED'
  | 'TIMEOUT'
  | 'NETWORK_ERROR'
  | 'CIRCUIT_OPEN'
  | 'UNKNOWN'

// ─── SBO9APIError — typed error class ────────────────────────────────────────

export class SBO9APIError extends Error {
  constructor(
    public readonly code: SBO9ErrorCode,
    message: string,
  ) {
    super(message)
    this.name = 'SBO9APIError'
    // Restore prototype chain (required in ES5 transpile targets)
    Object.setPrototypeOf(this, new.target.prototype)
  }
}

// ─── ServiceCall — shape returned by sbo9dataapi ─────────────────────────────

export interface ServiceCall {
  callId: string
  clientName: string
  clientRut: string
  vehiclePlate: string
  vehicleModel: string
  mileage: number
  status: string
  createdAt: string
  // ─── Phase 3.A extensions ─────────────────────────────────────────────────
  itemCode?: string
  serialNumber?: string
  color?: string
  year?: number
  vin?: string
  // ─── Phase 3.B extensions ─────────────────────────────────────────────────
  insurer?: string
}

// ─── FormSubmissionRequest — payload to submit a form ─────────────────────────

export interface FormSubmissionRequest {
  callId: string
  formType: 'INGRESO' | 'CONTROL' | 'ENTREGA' | 'CIERRE'
  fields: Record<string, unknown>
  attachmentBuffer?: Buffer
}

// ─── SBO9APIResponse — generic response envelope ─────────────────────────────

export interface SBO9APIResponse<T = unknown> {
  success: boolean
  data?: T
  error?: string
}

// ─── ControlSubmitResponse — CONTROL form submission response ─────────────────

export interface ControlSubmitResponse {
  success: boolean
  docId: string
  photoWarning?: boolean
  emailWarning?: boolean
}

// ─── EntregaSubmitResponse — ENTREGA form submission response ─────────────────

export interface EntregaSubmitResponse {
  success: true
  docId: string
  signatureWarning?: boolean
  emailWarning?: boolean
}

// ─── CierreSubmitResponse — CIERRE form submission response ──────────────────

export interface CierreSubmitResponse {
  success: true
  docId: string
  emailWarning?: boolean
}

// ─── Phase 3.E — Cross-form integration types ────────────────────────────────

export type FormType = 'INGRESO' | 'CONTROL' | 'ENTREGA' | 'CIERRE'

export type FormState = 'draft' | 'submitted' | 'pending'

export interface FormStatus {
  state: FormState
  lastModified?: string
}

export interface DashboardEntry {
  callId: string
  INGRESO?: FormStatus
  CONTROL?: FormStatus
  ENTREGA?: FormStatus
  CIERRE?: FormStatus
}
