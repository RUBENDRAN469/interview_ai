function toPdfAscii(text) {
  if (typeof text !== 'string') return ''
  return text
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/[\u2013\u2014]/g, '-')
    .replace(/[^\x20-\x7E]/g, ' ')
    .replace(/\\/g, '\\\\')
    .replace(/\(/g, '\\(')
    .replace(/\)/g, '\\)')
}

function wrapText(text, maxChars = 84) {
  const clean = String(text || '').replace(/\s+/g, ' ').trim()
  if (!clean) return []
  const words = clean.split(' ')
  const lines = []
  let current = ''

  for (const word of words) {
    if (!current) {
      current = word
    } else if (current.length + 1 + word.length <= maxChars) {
      current += ` ${word}`
    } else {
      lines.push(current)
      current = word
    }
  }
  if (current) lines.push(current)
  return lines
}

function buildPdfDocument(pagesLines) {
  // Objects: 1 = Catalog, 2 = Pages, 3 = Helvetica, 4 = Helvetica-Bold, then per-page [PageObj, ContentObj]
  const objects = []
  const pageObjectIds = []

  objects.push('<< /Type /Catalog /Pages 2 0 R >>')
  objects.push('') // placeholder for Pages object (id 2)
  objects.push('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>')
  objects.push('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>')

  for (const lines of pagesLines) {
    const pageId = objects.length + 1
    const contentId = pageId + 1
    pageObjectIds.push(pageId)

    const streamOps = ['BT']
    let y = 752

    for (const item of lines) {
      if (item.type === 'spacer') {
        y -= item.height || 8
        continue
      }
      const font = item.bold ? '/F2' : '/F1'
      const size = item.size || 10
      const leading = item.leading || size + 4
      streamOps.push(`${font} ${size} Tf`)
      streamOps.push(`1 0 0 1 48 ${y} Tm`)
      streamOps.push(`(${toPdfAscii(item.text)}) Tj`)
      y -= leading
    }

    streamOps.push('ET')
    const streamStr = streamOps.join('\n')

    objects.push(
      `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents ${contentId} 0 R >>`
    )
    objects.push(
      `<< /Length ${Buffer.byteLength(streamStr, 'ascii')} >>\nstream\n${streamStr}\nendstream`
    )
  }

  objects[1] = `<< /Type /Pages /Kids [${pageObjectIds
    .map((id) => `${id} 0 R`)
    .join(' ')}] /Count ${pageObjectIds.length} >>`

  const chunks = ['%PDF-1.4\n']
  const offsets = [0]

  for (let i = 0; i < objects.length; i += 1) {
    const currentLen = chunks.reduce(
      (sum, part) => sum + Buffer.byteLength(part, 'ascii'),
      0
    )
    offsets.push(currentLen)
    chunks.push(`${i + 1} 0 obj\n${objects[i]}\nendobj\n`)
  }

  const xrefStart = chunks.reduce(
    (sum, part) => sum + Buffer.byteLength(part, 'ascii'),
    0
  )

  const xrefLines = [
    `xref\n0 ${objects.length + 1}\n`,
    '0000000000 65535 f \n',
  ]
  for (let i = 1; i <= objects.length; i += 1) {
    xrefLines.push(`${String(offsets[i]).padStart(10, '0')} 00000 n \n`)
  }

  chunks.push(xrefLines.join(''))
  chunks.push(
    `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefStart}\n%%EOF\n`
  )

  return Buffer.from(chunks.join(''), 'ascii')
}

export function buildInterviewReportPdfBuffer(report) {
  const entries = []

  const addHeading = (text) => {
    entries.push({ type: 'spacer', height: 6 })
    entries.push({ text, bold: true, size: 13, leading: 18 })
  }

  const addLine = (text, { bold = false, size = 10, maxChars = 84 } = {}) => {
    const wrapped = wrapText(text, maxChars)
    for (const w of wrapped) {
      entries.push({ text: w, bold, size, leading: size + 4 })
    }
  }

  // Title & Summary
  entries.push({
    text: 'InterviewIQ AI - Final Interview Report',
    bold: true,
    size: 16,
    leading: 22,
  })
  addLine(
    `Session ID: ${report.interviewId} | Date: ${new Date(report.interviewDate).toUTCString()}`
  )
  addLine(
    `Role: ${report.metadata.role} (${report.metadata.experience}) | Track: ${report.metadata.interviewType} | Difficulty: ${report.metadata.difficulty}`
  )
  addLine(
    `Configured Duration: ${report.durationMinutes} min | Recorded Audio Time: ${report.actualRecordingSeconds}s | Status: ${report.completionStatus.toUpperCase()}`
  )

  addHeading('1. Interview Summary')
  addLine(
    `Overall Interview Score: ${report.overallInterviewScore !== null ? `${report.overallInterviewScore} / 100` : 'Incomplete (no evaluations yet)'}`,
    { bold: true }
  )
  addLine(
    `Questions: ${report.questionsAnswered} answered / ${report.totalQuestions} total (${report.questionsSkipped} skipped) | Evaluated: ${report.evaluatedCount}`
  )
  if (report.strongestCategory && report.weakestCategory) {
    addLine(
      `Strongest Category: ${report.strongestCategory.label} (${report.strongestCategory.averageScore}/100) | Weakest Category: ${report.weakestCategory.label} (${report.weakestCategory.averageScore}/100)`
    )
  }

  addHeading('2. Category Scores')
  for (const cat of report.categoryAverages) {
    addLine(
      `- ${cat.label} (${cat.weightPercent}%): ${cat.averageScore !== null ? `${cat.averageScore} / 100` : 'Pending'}`
    )
  }

  addHeading('3. Question-by-Question Feedback')
  if (report.questionReports.length === 0) {
    addLine('No answers have been submitted for this session.')
  } else {
    for (const q of report.questionReports) {
      entries.push({ type: 'spacer', height: 4 })
      addLine(
        `Q${q.questionNumber} [${q.category}] - ${q.evaluation ? `Score: ${q.evaluation.overallScore}/100 (${q.evaluation.performanceLabel})` : 'Evaluation Pending'}`,
        { bold: true }
      )
      addLine(`Prompt: ${q.questionPrompt}`)
      if (q.evaluation) {
        addLine(`Strengths: ${(q.evaluation.strengths || []).join('; ') || 'None noted'}`)
        addLine(`Improvements: ${(q.evaluation.improvementAreas || []).join('; ') || 'None noted'}`)
        addLine(`Tip: ${q.evaluation.practicalTip}`)
        if (q.evaluation.starAnalysis) {
          const s = q.evaluation.starAnalysis
          addLine(
            `STAR: Situation=${s.situation.status}, Task=${s.task.status}, Action=${s.action.status}, Result=${s.result.status}`
          )
        }
      }
    }
  }

  addHeading('4. Personalized Practice Plan')
  const plan = report.improvementPlan
  if (!plan?.hasData) {
    addLine(plan?.message || 'Evaluate at least one answer to generate a practice plan.')
  } else {
    addLine(`Source: ${plan.label || plan.source}`, { bold: true })
    for (const p of plan.topPriorities || []) {
      addLine(`Priority ${p.rank}: ${p.criterion} (${p.currentAverage}/100) - ${p.reason}`)
    }
    if (plan.recommendedNextInterviewType) {
      addLine(
        `Recommended Next Track: ${plan.recommendedNextInterviewType.interviewType} - ${plan.recommendedNextInterviewType.reason}`
      )
    }
    for (const goal of plan.weeklyGoals || []) {
      addLine(`- Goal: ${goal}`)
    }
  }

  // Paginate cleanly (~45 lines per page)
  const pages = []
  let currentPage = []
  let lineCount = 0

  for (const item of entries) {
    if (lineCount >= 44) {
      pages.push(currentPage)
      currentPage = []
      lineCount = 0
    }
    currentPage.push(item)
    lineCount += item.type === 'spacer' ? 0.5 : 1
  }
  if (currentPage.length > 0) {
    pages.push(currentPage)
  }

  return buildPdfDocument(pages)
}
