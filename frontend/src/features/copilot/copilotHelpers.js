export const CORE_TECH_TOPICS = [
  'JavaScript',
  'React',
  'Node.js',
  'Express',
  'MongoDB',
  'SQL',
  'Python',
  'Java',
  'Data Structures and Algorithms',
  'System Design',
  'APIs',
  'Cloud Fundamentals',
]

export const FRAMEWORK_STRUCTURES = {
  star: {
    id: 'star',
    label: 'STAR Method (Behavioural)',
    sections: [
      {
        key: 'situation',
        title: 'Situation',
        placeholder: 'Describe the real context, team, or problem you faced...',
      },
      {
        key: 'task',
        title: 'Task',
        placeholder: 'What specific responsibility or goal were you accountable for?',
      },
      {
        key: 'action',
        title: 'Action',
        placeholder: 'Detail the concrete steps YOU took and decisions you made...',
      },
      {
        key: 'result',
        title: 'Result',
        placeholder: 'Share the measurable outcome or verified lesson learned...',
      },
    ],
  },
  technical: {
    id: 'technical',
    label: 'Technical Explanation',
    sections: [
      {
        key: 'definition',
        title: 'Definition',
        placeholder: 'Give a crisp 1–2 sentence definition in plain terms...',
      },
      {
        key: 'explanation',
        title: 'Explanation',
        placeholder: 'Explain how it works internally, lifecycle, or key mechanics...',
      },
      {
        key: 'example',
        title: 'Example',
        placeholder: 'Walk through a real implementation or practical scenario...',
      },
      {
        key: 'conclusion',
        title: 'Conclusion',
        placeholder: 'Summarize trade-offs, edge cases, or when to choose alternatives...',
      },
    ],
  },
  coding: {
    id: 'coding',
    label: 'Coding Problem Walkthrough',
    sections: [
      {
        key: 'problem',
        title: 'Problem',
        placeholder: 'Restate inputs, constraints, and edge cases in your own words...',
      },
      {
        key: 'approach',
        title: 'Approach',
        placeholder: 'Compare brute-force vs optimal data structures / algorithm...',
      },
      {
        key: 'implementation',
        title: 'Implementation',
        placeholder: 'Outline key steps, invariants, and boundary checks...',
      },
      {
        key: 'complexity',
        title: 'Complexity',
        placeholder: 'State exact Time O(...) and Space O(...) complexity...',
      },
    ],
  },
  system_design: {
    id: 'system_design',
    label: 'System Design Blueprint',
    sections: [
      {
        key: 'requirements',
        title: 'Requirements',
        placeholder: 'Clarify functional scope, traffic scale, and latency/consistency goals...',
      },
      {
        key: 'architecture',
        title: 'Architecture',
        placeholder: 'Sketch APIs, services, storage engines, and data flow...',
      },
      {
        key: 'tradeOffs',
        title: 'Trade-offs',
        placeholder: 'Justify database, caching, queue, or protocol trade-offs...',
      },
      {
        key: 'scalability',
        title: 'Scalability',
        placeholder: 'Cover bottlenecks, sharding/replication, failover, and observability...',
      },
    ],
  },
}

export function inferFrameworkFromCategory(category) {
  switch (category) {
    case 'Behavioural':
    case 'HR':
      return 'star'
    case 'Coding':
      return 'coding'
    case 'System Design':
      return 'system_design'
    default:
      return 'technical'
  }
}

export function assembleStructuredAnswer(frameworkId, notesBySection = {}) {
  const def = FRAMEWORK_STRUCTURES[frameworkId] || FRAMEWORK_STRUCTURES.technical
  return def.sections
    .map((sec) => {
      const text = (notesBySection[sec.key] || '').trim()
      if (!text) return null
      return `${sec.title}: ${text}`
    })
    .filter(Boolean)
    .join('\n\n')
}

export function extractSuggestedTopicsFromQuestion(questionPrompt = '') {
  if (!questionPrompt) return []
  const lower = questionPrompt.toLowerCase()
  const matched = CORE_TECH_TOPICS.filter((topic) => {
    const token = topic.toLowerCase().replace('data structures and algorithms', 'algorithm')
    return lower.includes(token) || (topic === 'APIs' && /\bapi\b|\brest\b|\bgraphql\b/.test(lower))
  })
  return matched.slice(0, 4)
}

export function stripUnsafeHtml(rawText = '') {
  return String(rawText || '')
    .replace(/<script[\s\S]*?>[\s\S]*?<\/script>/gi, '')
    .replace(/<style[\s\S]*?>[\s\S]*?<\/style>/gi, '')
    .replace(/<[^>]+>/g, '')
    .replace(/javascript:/gi, '')
}

export function parseInlineTokens(line = '') {
  const clean = stripUnsafeHtml(line)
  const tokens = []
  const pattern = /(\*\*[^*]+\*\*|`[^`]+`)/g
  let lastIdx = 0
  let match

  while ((match = pattern.exec(clean)) !== null) {
    if (match.index > lastIdx) {
      tokens.push({ type: 'text', value: clean.slice(lastIdx, match.index) })
    }
    const seg = match[0]
    if (seg.startsWith('**') && seg.endsWith('**')) {
      tokens.push({ type: 'bold', value: seg.slice(2, -2) })
    } else if (seg.startsWith('`') && seg.endsWith('`')) {
      tokens.push({ type: 'code', value: seg.slice(1, -1) })
    }
    lastIdx = pattern.lastIndex
  }

  if (lastIdx < clean.length) {
    tokens.push({ type: 'text', value: clean.slice(lastIdx) })
  }

  return tokens
}

export function parseSafeMarkdown(markdownText = '') {
  const normalized = stripUnsafeHtml(String(markdownText || '').replace(/\r\n/g, '\n'))
  if (!normalized.trim()) return []

  const lines = normalized.split('\n')
  const blocks = []
  let i = 0

  while (i < lines.length) {
    const line = lines[i]
    const trimmed = line.trim()

    if (!trimmed) {
      i += 1
      continue
    }

    if (trimmed.startsWith('```')) {
      const lang = trimmed.slice(3).trim()
      const codeLines = []
      i += 1
      while (i < lines.length && !lines[i].trim().startsWith('```')) {
        codeLines.push(lines[i])
        i += 1
      }
      i += 1
      blocks.push({ type: 'codeblock', lang, code: codeLines.join('\n') })
      continue
    }

    const headingMatch = trimmed.match(/^(#{1,3})\s+(.+)$/)
    if (headingMatch) {
      blocks.push({
        type: 'heading',
        level: headingMatch[1].length,
        tokens: parseInlineTokens(headingMatch[2]),
      })
      i += 1
      continue
    }

    if (trimmed.startsWith('> ')) {
      blocks.push({
        type: 'blockquote',
        tokens: parseInlineTokens(trimmed.slice(2)),
      })
      i += 1
      continue
    }

    if (/^[-*]\s+/.test(trimmed)) {
      const items = []
      while (i < lines.length && /^[-*]\s+/.test(lines[i].trim())) {
        items.push(parseInlineTokens(lines[i].trim().replace(/^[-*]\s+/, '')))
        i += 1
      }
      blocks.push({ type: 'ul', items })
      continue
    }

    if (/^\d+\.\s+/.test(trimmed)) {
      const items = []
      while (i < lines.length && /^\d+\.\s+/.test(lines[i].trim())) {
        items.push(parseInlineTokens(lines[i].trim().replace(/^\d+\.\s+/, '')))
        i += 1
      }
      blocks.push({ type: 'ol', items })
      continue
    }

    const paraLines = []
    while (
      i < lines.length &&
      lines[i].trim() &&
      !lines[i].trim().startsWith('```') &&
      !/^#{1,3}\s+/.test(lines[i].trim()) &&
      !/^[-*]\s+/.test(lines[i].trim()) &&
      !/^\d+\.\s+/.test(lines[i].trim()) &&
      !lines[i].trim().startsWith('> ')
    ) {
      paraLines.push(lines[i].trim())
      i += 1
    }
    blocks.push({
      type: 'paragraph',
      tokens: parseInlineTokens(paraLines.join(' ')),
    })
  }

  return blocks
}
