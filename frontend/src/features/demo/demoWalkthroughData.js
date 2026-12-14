export const DEMO_CONFIGURATION = {
  isDemoData: true,
  role: 'MERN Stack Developer',
  experience: 'Intermediate (2–4 years)',
  interviewType: 'Technical',
  difficulty: 'Medium',
  durationMinutes: 20,
  questionCount: 5,
  language: 'English',
  personality: 'Professional Recruiter',
  sampleResumeHighlights: ['React 19', 'Node.js', 'Express', 'MongoDB', 'Redis'],
}

export const DEMO_QUESTIONS = [
  {
    id: 'demo-q-1',
    number: 1,
    category: 'Technical',
    difficulty: 'Medium',
    prompt:
      'How would you design API rate limiting and caching in an Express + MongoDB backend to prevent database overload during traffic spikes?',
    sampleTranscript:
      'I would start with an API gateway or Express middleware enforcing sliding-window rate limits per IP or session token backed by Redis, while adding short-TTL cache-aside lookups for hot read endpoints and indexed MongoDB queries with explicit timeouts.',
  },
  {
    id: 'demo-q-2',
    number: 2,
    category: 'Behavioural',
    difficulty: 'Medium',
    prompt:
      'Tell me about a time you diagnosed a slow production endpoint and balanced speed of recovery with long-term reliability.',
    sampleTranscript:
      'In a checkout service incident, p95 latency spiked after a release. I inspected slow query logs, identified an unindexed collection scan, deployed a compound index first to restore SLOs, then added query regression alerts in CI.',
  },
]

export const DEMO_EVALUATION_REPORT = {
  isDemoData: true,
  overallScore: 84.5,
  performanceLabel: 'Good',
  formulaNote:
    'DEMO DATA — Computed with the exact InterviewIQ rubric: Relevance (25%) + Clarity (20%) + Depth (20%) + Structure (15%) + Technical Accuracy (20%).',
  criteria: [
    { key: 'relevance', label: 'Relevance', weightPercent: 25, score: 88 },
    { key: 'clarity', label: 'Clarity', weightPercent: 20, score: 85 },
    { key: 'depth', label: 'Depth', weightPercent: 20, score: 80 },
    { key: 'structure', label: 'Structure', weightPercent: 15, score: 82 },
    { key: 'technicalAccuracy', label: 'Technical Accuracy', weightPercent: 20, score: 86 },
  ],
  strengths: [
    'Clearly separates rate limiting at the middleware boundary from MongoDB query indexing.',
    'Explains practical recovery priority before longer-term preventative checks.',
    'Well-paced structure moving from edge protection to persistence layer.',
  ],
  improvementAreas: [
    'Mention cache invalidation strategy and failure fallback if Redis is temporarily unreachable.',
    'Quantify concrete latency targets or SLO thresholds.',
  ],
  missingKeyPoints: [
    'Graceful degradation when cache store fails',
    'Consistent 429 Retry-After headers',
  ],
  improvedSampleAnswer:
    'DEMO EXAMPLE TO PERSONALIZE: I would pair per-route rate limiting (`express-rate-limit` with standard `Retry-After` headers) with a Redis cache-aside layer for high-read documents. On cache misses or cache unavailability, queries fall back cleanly to indexed MongoDB reads bounded by timeouts.',
  starExample: {
    situation: { status: 'Present', explanation: 'Clear production latency spike context.' },
    task: { status: 'Present', explanation: 'Restoring checkout p95 latency safely.' },
    action: { status: 'Present', explanation: 'Inspected logs, added compound index, and set alerts.' },
    result: { status: 'Weak', explanation: 'Quantify exact before/after ms or % recovery when known.' },
  },
  speakingSample: {
    wpm: 146,
    speedZone: 'Comfortable (130–170 WPM coaching guideline)',
    fillerCount: 2,
    fillerPer100Words: 3.1,
    significantPauses: 2,
  },
}
