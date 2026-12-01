import {
  errorResponse,
  isAllowedOrigin,
  jsonResponse,
} from '../../shared/http'

/** GET /api/health — lightweight availability check. No Gemini, no Firebase. */
export const onRequestGet = async (context: { request: Request }) => {
  const { request } = context

  if (!isAllowedOrigin(request)) {
    return errorResponse(403, 'FORBIDDEN', 'Origin not allowed.')
  }

  return jsonResponse(200, {
    status: 'ok',
    service: 'bitewise-api',
    checkedAt: new Date().toISOString(),
  })
}
