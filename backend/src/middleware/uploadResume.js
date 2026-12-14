import multer from 'multer'
import { ApiError } from '../utils/ApiError.js'

export const MAX_RESUME_UPLOAD_BYTES = 5 * 1024 * 1024

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: MAX_RESUME_UPLOAD_BYTES,
    files: 1,
  },
})

export function uploadResumeMiddleware(req, res, next) {
  const singleUpload = upload.single('resume')

  singleUpload(req, res, (err) => {
    if (!err) {
      return next()
    }

    if (err instanceof multer.MulterError) {
      if (err.code === 'LIMIT_FILE_SIZE') {
        return next(
          new ApiError(
            400,
            'Uploaded resume exceeds the maximum 5 MB file size limit.',
            'FILE_TOO_LARGE'
          )
        )
      }
      if (err.code === 'LIMIT_UNEXPECTED_FILE') {
        return next(
          new ApiError(
            400,
            'Upload field must be named "resume" and contain a single PDF or DOCX file.',
            'INVALID_UPLOAD_FIELD'
          )
        )
      }
      return next(new ApiError(400, err.message, 'UPLOAD_ERROR'))
    }

    return next(err)
  })
}
