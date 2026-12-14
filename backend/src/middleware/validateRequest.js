export function validateRequest(schema, source = 'query') {
  return function validationMiddleware(req, _res, next) {
    const parsed = schema.safeParse(req[source])
    if (!parsed.success) {
      return next(parsed.error)
    }

    req.validated = {
      ...(req.validated || {}),
      [source]: parsed.data,
    }
    return next()
  }
}
