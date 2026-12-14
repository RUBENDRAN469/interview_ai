import { z } from 'zod'
import { aiService as defaultAiService } from './ai/aiService.js'
import { extractJsonObject } from './aiEvaluation.service.js'
import { matchKnownTerms } from './resumeAnalyzer.service.js'

const JD_TECH_TERMS = [
  'JavaScript',
  'TypeScript',
  'Python',
  'Java',
  'C++',
  'C#',
  'Go',
  'SQL',
  'HTML',
  'CSS',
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
  'CI/CD',
  'REST API',
  'WebSockets',
  'Microservices',
  'System Design',
  'Unit Testing',
  'Jest',
  'Linux',
  'Agile',
  'Communication',
  'Leadership',
]

const RELATED_FAMILIES = {
  'Next.js': ['React', 'JavaScript', 'TypeScript'],
  React: ['JavaScript', 'TypeScript', 'Next.js'],
  Express: ['Node.js', 'JavaScript', 'REST API'],
  'Node.js': ['JavaScript', 'Express', 'TypeScript'],
  PostgreSQL: ['SQL', 'MySQL'],
  MySQL: ['SQL', 'PostgreSQL'],
  MongoDB: ['Mongoose', 'Node.js'],
  Kubernetes: ['Docker', 'Linux'],
  Docker: ['Linux', 'CI/CD'],
  Microservices: ['REST API', 'Docker', 'System Design'],
  'System Design': ['Microservices', 'Redis', 'Docker'],
}

function extractJdLines(jobDescription, pattern, limit = 5) {
  return jobDescription
    .split('\n')
    .map((l) => l.replace(/^[•●▪\-*]\s*/, '').trim())
    .filter((l) => l.length >= 12 && l.length <= 240 && pattern.test(l))
    .slice(0, limit)
}

const aiPrepSchema = z.object({
  suggestedPreparationTopics: z.array(z.string().trim().min(1)).max(6),
})

export async function matchResumeToJobDescription(
  { resumeFacts, resumeText = '', jobDescription, targetRole = '' },
  { aiClient = defaultAiService } = {}
) {
  const jdTerms = matchKnownTerms(jobDescription, JD_TECH_TERMS)

  const preferredLines = extractJdLines(
    jobDescription,
    /\b(preferred|nice to have|bonus|plus|desirable)\b/i,
    6
  ).join('\n')

  const preferredSkills = preferredLines
    ? matchKnownTerms(preferredLines, jdTerms)
    : []
  const requiredSkills = jdTerms.filter((t) => !preferredSkills.includes(t))

  const experienceExpectations = extractJdLines(
    jobDescription,
    /\b(\d+\+?\s*years?|fresher|entry[- ]level|junior|senior|bachelor|degree)\b/i,
    4
  )

  const responsibilities = extractJdLines(
    jobDescription,
    /\b(build|design|develop|maintain|collaborate|architect|optimize|implement|lead|test|deploy)\b/i,
    5
  )

  const resumeSkillsLower = new Set(
    [
      ...(resumeFacts?.technicalSkills || []),
      ...(resumeFacts?.softSkills || []),
      ...matchKnownTerms(resumeText, JD_TECH_TERMS),
    ].map((s) => s.toLowerCase())
  )

  const matchedSkills = []
  const partiallyMatchedSkills = []
  const missingSkills = []

  for (const term of jdTerms) {
    if (resumeSkillsLower.has(term.toLowerCase())) {
      matchedSkills.push(term)
      continue
    }

    const relatives = RELATED_FAMILIES[term] || []
    const hasRelated = relatives.some((rel) =>
      resumeSkillsLower.has(rel.toLowerCase())
    )

    if (hasRelated) {
      partiallyMatchedSkills.push({
        skill: term,
        relatedResumeSkills: relatives.filter((rel) =>
          resumeSkillsLower.has(rel.toLowerCase())
        ),
      })
    } else {
      missingSkills.push(term)
    }
  }

  let suggestedPreparationTopics = [
    ...missingSkills.slice(0, 4).map((s) => `Core fundamentals & hands-on practice with ${s}`),
    ...partiallyMatchedSkills
      .slice(0, 2)
      .map(
        (p) =>
          `Bridge ${p.relatedResumeSkills.join('/')} experience into ${p.skill} concepts`
      ),
  ]

  if (suggestedPreparationTopics.length === 0 && matchedSkills.length > 0) {
    suggestedPreparationTopics = matchedSkills
      .slice(0, 4)
      .map((s) => `Deep-dive architecture & production trade-offs in ${s}`)
  }

  let aiEnriched = false
  if (aiClient.isConfigured()) {
    try {
      const completion = await aiClient.generateCompletion({
        systemPrompt:
          'Suggest up to 5 concise interview preparation topics based strictly on missing/partial skills between resume and job description. Do not state hiring probabilities. Return JSON: { "suggestedPreparationTopics": string[] }',
        userPrompt: JSON.stringify({
          targetRole,
          matchedSkills,
          partiallyMatchedSkills,
          missingSkills,
          responsibilities,
        }),
        temperature: 0.2,
      })
      const parsed = extractJsonObject(completion.rawText)
      const valid = aiPrepSchema.safeParse(parsed)
      if (valid.success && valid.data.suggestedPreparationTopics.length > 0) {
        suggestedPreparationTopics = valid.data.suggestedPreparationTopics
        aiEnriched = true
      }
    } catch {
      // Keep deterministic preparation topics cleanly
    }
  }

  return {
    targetRole: targetRole || 'Target Role',
    requiredSkills,
    preferredSkills,
    technologies: jdTerms,
    experienceExpectations,
    responsibilities,
    matchedSkills,
    partiallyMatchedSkills,
    missingSkills,
    suggestedPreparationTopics,
    aiEnriched,
    advisoryDisclaimer:
      'Skill alignment overview for interview preparation only — not a hiring probability or recruitment decision.',
  }
}
