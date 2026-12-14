import { QUESTION_BANK } from '../data/questionBank.js'

const DIFFICULTY_RANK = {
  Easy: 1,
  Medium: 2,
  Hard: 3,
  Expert: 4,
}

export function selectQuestions({
  category = 'Technical',
  difficulty,
  role = 'Software Engineer',
  count = 5,
} = {}) {
  const safeRole = role?.trim() || 'Software Engineer'

  let pool =
    category === 'Mixed'
      ? [...QUESTION_BANK]
      : QUESTION_BANK.filter((q) => q.category === category)

  if (difficulty) {
    const exactOrNear = [...pool].sort((a, b) => {
      const distA = Math.abs(
        (DIFFICULTY_RANK[a.difficulty] || 2) - (DIFFICULTY_RANK[difficulty] || 2)
      )
      const distB = Math.abs(
        (DIFFICULTY_RANK[b.difficulty] || 2) - (DIFFICULTY_RANK[difficulty] || 2)
      )
      return distA - distB
    })
    pool = exactOrNear
  }

  // If count exceeds single-category bank size, cycle in complementary questions cleanly
  const selected = []
  let index = 0
  while (selected.length < count && pool.length > 0) {
    const item = pool[index % pool.length]
    const cycle = Math.floor(index / pool.length)
    selected.push({
      id: cycle === 0 ? item.id : `${item.id}-v${cycle + 1}`,
      number: selected.length + 1,
      category: item.category,
      difficulty: item.difficulty,
      prompt: item.prompt.replaceAll('{role}', safeRole),
      hint: item.hint,
      isDemo: true,
      source: 'demo_question_bank',
    })
    index += 1
  }

  return {
    category,
    difficulty: difficulty || 'Adaptive',
    role: safeRole,
    totalReturned: selected.length,
    isDemoContent: true,
    aiGenerated: false,
    questions: selected,
  }
}
