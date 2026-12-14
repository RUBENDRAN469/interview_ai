import { Router } from 'express'
import { getQuestions } from '../controllers/question.controller.js'
import { validateRequest } from '../middleware/validateRequest.js'
import { getQuestionsQuerySchema } from '../validators/question.validator.js'

const questionRouter = Router()

questionRouter.get(
  '/',
  validateRequest(getQuestionsQuerySchema, 'query'),
  getQuestions
)

export default questionRouter
