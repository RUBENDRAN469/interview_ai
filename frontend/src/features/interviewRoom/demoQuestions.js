const DEMO_QUESTION_BANK = {
  Technical: [
    'Walk me through how you would structure a scalable API layer and handle error propagation cleanly for a {role} application.',
    'How do you diagnose and resolve slow database queries or N+1 bottlenecks in production?',
    'Explain the trade-offs between stateless JWT authentication and server-side session storage.',
    'What strategies do you use to keep frontend state predictable and minimize unnecessary re-renders?',
    'Describe a challenging production bug you debugged and how you prevented regressions afterward.',
  ],
  HR: [
    'Tell me about your background and what motivates you to pursue a {role} opportunity right now.',
    'What kind of engineering culture and feedback style helps you do your best work?',
    'Describe a time your priorities shifted unexpectedly—how did you adapt and communicate?',
    'Where do you want to grow technically over the next 12 to 18 months?',
    'What questions would you ask a hiring team to evaluate whether a role is the right fit?',
  ],
  Behavioural: [
    'Tell me about a time you disagreed with a technical decision on your team. How did you resolve it?',
    'Describe a situation where you took ownership of an ambiguous problem without clear instructions.',
    'Tell me about a deadline that was at risk and the trade-offs you made to deliver safely.',
    'Describe a piece of constructive feedback you received and how it changed your approach.',
    'Share an example of mentoring or unblocking a teammate during a complex task.',
  ],
  Coding: [
    'How would you design an efficient algorithm to detect duplicates in a streaming dataset with bounded memory?',
    'Explain how you choose between a hash map, a heap, and a balanced tree when optimizing latency.',
    'Walk through how you validate edge cases—empty inputs, cycles, and overflow—before finalizing code.',
    'How would you implement an in-memory LRU cache with O(1) get and put operations?',
    'Describe how you reason about time and space complexity when refactoring nested loops.',
  ],
  'System Design': [
    'Design a rate limiter for a multi-region API gateway supporting burst traffic and strict per-tenant quotas.',
    'How would you architect a real-time notification pipeline for hundreds of thousands of concurrent users?',
    'Explain how you partition data, choose caching strategies, and handle cache invalidation at scale.',
    'How do you design idempotent background job processing with retries and dead-letter queues?',
    'Walk through how you monitor tail latency (p99) and isolate cascading microservice failures.',
  ],
  Mixed: [
    'Introduce your experience as a {role} and highlight one project architecture decision you are proud of.',
    'How do you balance writing clean, maintainable code against shipping quickly under product deadlines?',
    'Walk through how you would optimize a slow endpoint from database query down to client rendering.',
    'Tell me about a time you owned a failure in production and what systemic fix you introduced.',
    'If you had to scale this system 10x next quarter, what would you measure and refactor first?',
  ],
}

export function getDemoQuestions(config) {
  const type = config?.interviewType || 'Technical'
  const role = config?.role || 'Software Engineer'
  const templates = DEMO_QUESTION_BANK[type] || DEMO_QUESTION_BANK.Technical

  const targetCount = Math.min(
    templates.length,
    Math.max(3, Math.min(5, config?.questionCount || 5))
  )

  return templates.slice(0, targetCount).map((prompt, index) => ({
    id: `demo-q-${index + 1}`,
    number: index + 1,
    category: type,
    text: prompt.replaceAll('{role}', role),
  }))
}
