import path from 'node:path'
import { ApiError } from '../utils/ApiError.js'

let pdfDepsPromise = null

async function loadPdfDependencies() {
  if (!pdfDepsPromise) {
    pdfDepsPromise = (async () => {
      const workerMod = await import('pdf-parse/worker').catch(() => null)
      const pdfMod = await import('pdf-parse')
      if (workerMod?.getData && typeof pdfMod.PDFParse?.setWorker === 'function') {
        pdfMod.PDFParse.setWorker(workerMod.getData())
      }
      return {
        PDFParse: pdfMod.PDFParse,
        PasswordException: pdfMod.PasswordException,
        CanvasFactory: workerMod?.CanvasFactory,
      }
    })().catch((err) => {
      pdfDepsPromise = null
      throw err
    })
  }
  return pdfDepsPromise
}

const ALLOWED_PDF_MIMES = new Set(['application/pdf', 'application/x-pdf'])
const ALLOWED_DOCX_MIMES = new Set([
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/zip',
  'application/octet-stream',
])

function sanitizeExtractedText(raw) {
  if (typeof raw !== 'string') return ''
  return raw
    .replace(/\u0000/g, '')
    .replace(/[\u0001-\u0008\u000B\u000C\u000E-\u001F]/g, ' ')
    .replace(/\r\n/g, '\n')
    .replace(/[ \t]{2,}/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .trim()
}

function isPdfBuffer(buffer) {
  if (!buffer || buffer.length < 5) return false
  return buffer.subarray(0, 5).toString('ascii') === '%PDF-'
}

function isZipBuffer(buffer) {
  if (!buffer || buffer.length < 4) return false
  return (
    buffer[0] === 0x50 &&
    buffer[1] === 0x4b &&
    buffer[2] === 0x03 &&
    buffer[3] === 0x04
  )
}

function hasPdfEncryptMarker(buffer) {
  // Check raw PDF header/trailer text for /Encrypt dictionary
  const sample = buffer.toString('latin1')
  return /\/Encrypt\b/.test(sample)
}

export async function extractResumeTextFromFile(file) {
  if (!file || !Buffer.isBuffer(file.buffer)) {
    throw new ApiError(
      400,
      'A PDF or DOCX resume file is required.',
      'RESUME_FILE_REQUIRED'
    )
  }

  if (file.buffer.length === 0) {
    throw new ApiError(
      400,
      'Uploaded resume file is empty.',
      'EMPTY_RESUME_FILE'
    )
  }

  const ext = path.extname(file.originalname || '').toLowerCase()
  const mime = (file.mimetype || '').toLowerCase()

  if (ext !== '.pdf' && ext !== '.docx') {
    throw new ApiError(
      400,
      'Unsupported file extension. Only PDF (.pdf) and DOCX (.docx) resumes are accepted.',
      'UNSUPPORTED_FILE_TYPE'
    )
  }

  let extracted = ''

  if (ext === '.pdf') {
    if (mime && !ALLOWED_PDF_MIMES.has(mime)) {
      throw new ApiError(
        400,
        'File MIME type does not match a valid PDF document.',
        'UNSUPPORTED_FILE_TYPE'
      )
    }

    if (!isPdfBuffer(file.buffer)) {
      throw new ApiError(
        400,
        'Invalid or corrupted PDF file contents (missing %PDF- signature).',
        'CORRUPTED_FILE'
      )
    }

    if (hasPdfEncryptMarker(file.buffer)) {
      throw new ApiError(
        400,
        'Encrypted or password-protected PDF files cannot be analyzed. Please upload an unlocked PDF.',
        'ENCRYPTED_FILE'
      )
    }

    let pdfDeps
    try {
      pdfDeps = await loadPdfDependencies()
    } catch {
      throw new ApiError(
        503,
        'PDF parser runtime is unavailable in this server environment. Please try uploading a .docx resume.',
        'PDF_PARSER_UNAVAILABLE'
      )
    }

    const { PDFParse, PasswordException, CanvasFactory } = pdfDeps
    const parser = new PDFParse(
      CanvasFactory ? { data: file.buffer, CanvasFactory } : { data: file.buffer }
    )
    try {
      const result = await parser.getText()
      extracted = sanitizeExtractedText(result?.text || '')
    } catch (err) {
      if (
        (PasswordException && err instanceof PasswordException) ||
        /password|encrypt/i.test(err?.message || '')
      ) {
        throw new ApiError(
          400,
          'Encrypted or password-protected PDF files cannot be analyzed.',
          'ENCRYPTED_FILE'
        )
      }
      throw new ApiError(
        400,
        'Unable to read PDF contents. The file may be corrupted or malformed.',
        'CORRUPTED_FILE'
      )
    } finally {
      await parser.destroy().catch(() => {})
    }
  } else {
    // .docx
    if (mime && !ALLOWED_DOCX_MIMES.has(mime)) {
      throw new ApiError(
        400,
        'File MIME type does not match a valid DOCX document.',
        'UNSUPPORTED_FILE_TYPE'
      )
    }

    if (!isZipBuffer(file.buffer)) {
      throw new ApiError(
        400,
        'Invalid or corrupted DOCX file contents (invalid ZIP container).',
        'CORRUPTED_FILE'
      )
    }

    try {
      const mammothMod = await import('mammoth')
      const mammoth = mammothMod.default || mammothMod
      const result = await mammoth.extractRawText({ buffer: file.buffer })
      extracted = sanitizeExtractedText(result?.value || '')
    } catch {
      throw new ApiError(
        400,
        'Unable to read DOCX contents. The file may be corrupted or encrypted.',
        'CORRUPTED_FILE'
      )
    }
  }

  const alphaNumericCount = (extracted.match(/[a-zA-Z0-9]/g) || []).length
  if (extracted.length < 20 || alphaNumericCount < 10) {
    throw new ApiError(
      422,
      'No readable text was found in this resume. Scanned image-only or blank documents cannot be parsed.',
      'EMPTY_RESUME_TEXT'
    )
  }

  return {
    fileName: path.basename(file.originalname || 'resume'),
    fileType: ext.slice(1).toUpperCase(),
    fileSizeBytes: file.buffer.length,
    characterCount: extracted.length,
    text: extracted,
  }
}
