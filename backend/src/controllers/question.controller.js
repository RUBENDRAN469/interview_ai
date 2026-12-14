import { selectQuestions } from '../services/question.service.js'
import { sendSuccess } from '../utils/ApiResponse.js'

export function getQuestions(req, res) {
  const query = req.validated?.query || {}
  const result = selectQuestions(query)

  return sendSuccess(res, {
    statusCode: 200,
    message: 'Demo interview questions loaded',
    data: result,
  })
}
