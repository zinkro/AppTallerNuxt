// POST /api/sbo9/ingreso/submit
// Submits complete form (stub for Phase 3)

export interface SubmitResponse {
  success: boolean
  docId: string
  message: string
}

export function buildSubmitResponse(): SubmitResponse {
  return {
    success: true,
    docId: `DOC-${Date.now()}`,
    message: 'Form submitted (stub for Phase 3)',
  }
}

export function validateSubmitBody(body: unknown): boolean {
  return body !== null && body !== undefined
}

export default defineEventHandler(async (event) => {
  try {
    const body = await readBody(event)

    if (!validateSubmitBody(body)) {
      throw createError({
        statusCode: 400,
        message: 'Form submission failed',
        data: { field: 'unknown' },
      })
    }

    // Phase 3: Validate full form + upload files + call sbo9dataapi
    // Phase 2A: Accept and return success stub
    return buildSubmitResponse()
  } catch (_err) {
    if ((_err as { statusCode?: number }).statusCode) {
      throw _err
    }
    throw createError({
      statusCode: 400,
      message: 'Form submission failed',
      data: { field: 'unknown' },
    })
  }
})
