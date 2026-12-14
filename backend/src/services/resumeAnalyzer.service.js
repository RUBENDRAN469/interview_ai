import crypto from 'node:crypto'
import { z } from 'zod'
import { aiService as defaultAiService } from './ai/aiService.js'
import { extractJsonObject } from './aiEvaluation.service.js'

const resumeAnalysisStore = new Map()

const SKILL_TAXONOMY = {
  programmingLanguages: [
    'JavaScript',
    'TypeScript',
    'Python',
    'Java',
    'C++',
    'C#',
    'Go',
    'Rust',
    'SQL',
    'HTML',
    'CSS',
    'PHP',
    'Ruby',
    'Kotlin',
    'Swift',
  ],
  frameworks: [
    'React',
    'Next.js',
    'Node.js',
    'Express',
    'Angular',
    'Vue',
    'Django',
    'Flask',
    'FastAPI',
    'Spring Boot',
    'Tailwind CSS',
    'Redux',
    'GraphQL',
    'Mongoose',
  ],
  toolsAndTechnologies: [
    'MongoDB',
    'PostgreSQL',
    'MySQL',
    'Redis',
    'Docker',
    'Kubernetes',
    'AWS',
    'Azure',
    'GCP',
    'Git',
    'GitHub Actions',
    'CI/CD',
    'REST API',
    'WebSockets',
    'Jest',
    'Vite',
    'Linux',
    'Nginx',
    'JWT',
  ],
  softSkills: [
    'Communication',
    'Leadership',
    'Teamwork',
    'Problem Solving',
    'Agile',
    'Scrum',
    'Mentoring',
    'Time Management',
    'Collaboration',
    'Adaptability',
    'Critical Thinking',
  ],
}

function escapeRegExp(str) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

export function matchKnownTerms(text, terms) {
  const found = []
  for (const term of terms) {
    // Handle symbols like C++, C#, Node.js cleanly
    const pattern = new RegExp(
      `(^|[^a-zA-Z0-9])${escapeRegExp(term)}($|[^a-zA-Z0-9])`,
      'i'
    )
    if (pattern.test(text)) {
      found.push(term)
    }
  }
  return found
}

const SECTION_HEADERS = {
  summary: /^(summary|profile|objective|about me)\b/i,
  skills: /^(skills|technical skills|core competencies|tech stack|technologies)\b/i,
  projects: /^(projects|personal projects|key projects|academic projects)\b/i,
  experience: /^(experience|work experience|employment|internship|internships)\b/i,
  education: /^(education|academic background|qualifications)\b/i,
  certifications: /^(certifications|certificates|licenses|courses)\b/i,
  achievements: /^(achievements|awards|honors|accomplishments)\b/i,
}

function splitResumeSections(text) {
  const lines = text
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean)

  const sections = {
    general: [],
    summary: [],
    skills: [],
    projects: [],
    experience: [],
    education: [],
    certifications: [],
    achievements: [],
  }

  let current = 'general'
  for (const line of lines) {
    const cleanHeading = line.replace(/[:\-–—]+$/, '').trim()
    let matchedSection = null
    if (cleanHeading.length <= 40) {
      for (const [secKey, regex] of Object.entries(SECTION_HEADERS)) {
        if (regex.test(cleanHeading)) {
          matchedSection = secKey
          break
        }
      }
    }

    if (matchedSection) {
      current = matchedSection
    } else {
      sections[current].push(line)
    }
  }

  return sections
}

function extractLinesList(lines, limit = 6) {
  return lines
    .map((l) => l.replace(/^[•●▪\-*]\s*/, '').trim())
    .filter((l) => l.length >= 6)
    .slice(0, limit)
}

export function extractResumeFacts(text) {
  const sections = splitResumeSections(text)

  const programmingLanguages = matchKnownTerms(
    text,
    SKILL_TAXONOMY.programmingLanguages
  )
  const frameworks = matchKnownTerms(text, SKILL_TAXONOMY.frameworks)
  const toolsAndTechnologies = matchKnownTerms(
    text,
    SKILL_TAXONOMY.toolsAndTechnologies
  )
  const softSkills = matchKnownTerms(text, SKILL_TAXONOMY.softSkills)

  const technicalSkills = Array.from(
    new Set([...programmingLanguages, ...frameworks, ...toolsAndTechnologies])
  )

  const projects = extractLinesList(sections.projects, 6)
  const workExperience = extractLinesList(sections.experience, 6)
  const certifications = extractLinesList(sections.certifications, 5)

  let education = extractLinesList(sections.education, 4)
  if (education.length === 0) {
    education = text
      .split('\n')
      .map((l) => l.trim())
      .filter((l) =>
        /\b(B\.?Tech|B\.?E\.?|B\.?Sc|M\.?Tech|M\.?Sc|Bachelor|Master|University|College|Degree)\b/i.test(
          l
        )
      )
      .slice(0, 3)
  }

  let keyAchievements = extractLinesList(sections.achievements, 5)
  if (keyAchievements.length === 0) {
    keyAchievements = text
      .split('\n')
      .map((l) => l.replace(/^[•●▪\-*]\s*/, '').trim())
      .filter(
        (l) =>
          l.length >= 15 &&
          l.length <= 220 &&
          /(\d+%|\bimproved\b|\breduced\b|\bincreased\b|\bwon\b|\baward|\branked\b)/i.test(
            l
          )
      )
      .slice(0, 4)
  }

  const checks = [
    {
      label: 'Technical Skills',
      present: technicalSkills.length >= 2,
      weight: 25,
    },
    {
      label: 'Projects',
      present: projects.length > 0,
      weight: 20,
    },
    {
      label: 'Education',
      present: education.length > 0,
      weight: 15,
    },
    {
      label: 'Work Experience / Internships',
      present: workExperience.length > 0,
      weight: 20,
    },
    {
      label: 'Certifications',
      present: certifications.length > 0,
      weight: 10,
    },
    {
      label: 'Quantified Achievements',
      present: keyAchievements.length > 0,
      weight: 10,
    },
  ]

  const completenessScore = checks.reduce(
    (sum, item) => sum + (item.present ? item.weight : 0),
    0
  )

  return {
    technicalSkills,
    programmingLanguages,
    frameworks,
    toolsAndTechnologies,
    softSkills,
    projects,
    education,
    certifications,
    workExperience,
    keyAchievements,
    completeness: {
      score: completenessScore,
      sectionsPresent: checks.filter((c) => c.present).map((c) => c.label),
      sectionsMissing: checks.filter((c) => !c.present).map((c) => c.label),
    },
  }
}

const aiResumeSuggestionsSchema = z.object({
  strengths: z.array(z.string().trim().min(1)).max(5),
  missingInformation: z.array(z.string().trim().min(1)).max(5),
  suggestedImprovements: z.array(z.string().trim().min(1)).max(5),
  roleSuitabilityInsights: z.string().trim().min(10).max(1200),
})

function sanitizeText(str, maxLen = 500) {
  return String(str || '')
    .replace(/<[^>]*>/g, '')
    .trim()
    .slice(0, maxLen)
}

export async function analyzeResumeDocument(
  parsedFile,
  { targetRole = '', aiClient = defaultAiService } = {}
) {
  const extractedFacts = extractResumeFacts(parsedFile.text)
  const analysisId = `rsm_${crypto.randomUUID()}`

  let aiInsights = {
    available: false,
    provider: aiClient.getStatus().provider,
    message:
      'AI provider is not configured; displaying extracted resume facts and structural completeness only.',
    strengths: [],
    missingInformation: extractedFacts.completeness.sectionsMissing,
    suggestedImprovements: [],
    roleSuitabilityInsights: null,
  }

  if (aiClient.isConfigured()) {
    try {
      const completion = await aiClient.generateCompletion({
        systemPrompt: [
          'You are a careful technical resume reviewer.',
          'Analyze ONLY the provided resume facts and text. Never invent qualifications, dates, degrees, or experience.',
          'Do NOT make hiring guarantees or recruitment decisions.',
          'Return strict JSON ONLY:',
          JSON.stringify({
            strengths: ['up to 4 grounded resume strengths'],
            missingInformation: ['up to 4 missing details or unclear sections'],
            suggestedImprovements: ['up to 4 concrete resume improvements'],
            roleSuitabilityInsights:
              'Advisory observations on alignment with target role without promising hiring outcomes.',
          }),
        ].join('\n'),
        userPrompt: JSON.stringify({
          targetRole: targetRole || 'General Software Engineering',
          extractedFacts,
          resumeExcerpt: parsedFile.text.slice(0, 4000),
        }),
        temperature: 0.2,
      })

      const parsedJson = extractJsonObject(completion.rawText)
      const validated = aiResumeSuggestionsSchema.safeParse(parsedJson)
      if (validated.success) {
        aiInsights = {
          available: true,
          provider: completion.provider || aiClient.getStatus().provider,
          message: 'AI suggestions generated from extracted resume content.',
          strengths: validated.data.strengths.map((s) => sanitizeText(s, 300)),
          missingInformation: validated.data.missingInformation.map((s) =>
            sanitizeText(s, 300)
          ),
          suggestedImprovements: validated.data.suggestedImprovements.map((s) =>
            sanitizeText(s, 300)
          ),
          roleSuitabilityInsights: sanitizeText(
            validated.data.roleSuitabilityInsights,
            1000
          ),
        }
      } else {
        aiInsights.message =
          'AI provider returned malformed suggestions; showing extracted resume facts only.'
      }
    } catch (err) {
      aiInsights.message =
        err?.message ||
        'AI suggestions temporarily unavailable; showing extracted resume facts only.'
    }
  }

  const record = {
    analysisId,
    storedPermanently: false,
    fileMetadata: {
      fileName: parsedFile.fileName,
      fileType: parsedFile.fileType,
      fileSizeBytes: parsedFile.fileSizeBytes,
      characterCount: parsedFile.characterCount,
    },
    extractedFacts,
    aiSuggestions: aiInsights,
    factDisclaimer:
      'Extracted Facts are parsed directly from your uploaded document. AI Suggestions are advisory only and never invent qualifications.',
    analyzedAt: new Date().toISOString(),
  }

  resumeAnalysisStore.set(analysisId, {
    ...record,
    rawTextExcerpt: parsedFile.text.slice(0, 6000),
  })

  return record
}

export function getStoredResumeAnalysis(analysisId) {
  return resumeAnalysisStore.get(analysisId) || null
}

export function deleteStoredResumeAnalysis(analysisId) {
  return resumeAnalysisStore.delete(analysisId)
}
