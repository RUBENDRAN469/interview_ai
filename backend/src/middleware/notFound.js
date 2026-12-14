import { ApiError } from '../utils/ApiError.js'

export function notFoundHandler(req, _res, next) {
  next(
    new ApiError(
      404,
      `Route ${req.method} ${req.originalUrl} was not found`,
      'ROUTE_NOT_FOUND'
    )
  )
}
