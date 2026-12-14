export const PRACTICE_PROMPTS = [
  {
    id: 'vp-1',
    category: 'Technical',
    prompt:
      'Explain a challenging architecture or performance issue you solved recently, including the trade-offs you evaluated.',
  },
  {
    id: 'vp-2',
    category: 'Behavioural',
    prompt:
      'Describe a time when you had to align teammates with conflicting technical opinions under a tight deadline.',
  },
  {
    id: 'vp-3',
    category: 'HR',
    prompt:
      'Introduce yourself in a concise pitch tailored to your target software engineering role and career goals.',
  },
  {
    id: 'vp-4',
    category: 'System Design',
    prompt:
      'Walk through how you would design a rate-limited notification API serving thousands of concurrent users.',
  },
  {
    id: 'vp-5',
    category: 'Coding',
    prompt:
      'Explain how you choose data structures and verify edge cases before writing code in an interview.',
  },
  {
    id: 'vp-6',
    category: 'Technical',
    prompt:
      'Compare SQL and NoSQL data modeling trade-offs for a multi-tenant analytics dashboard.',
  },
]

export const CHALLENGE_DURATIONS = [
  { seconds: 60, label: '1-Minute Challenge' },
  { seconds: 120, label: '2-Minute Challenge' },
  { seconds: 180, label: '3-Minute Challenge' },
]

export function getRandomPracticePrompt(excludeId = null) {
  const pool = excludeId
    ? PRACTICE_PROMPTS.filter((p) => p.id !== excludeId)
    : PRACTICE_PROMPTS
  return pool[Math.floor(Math.random() * pool.length)] || PRACTICE_PROMPTS[0]
}
