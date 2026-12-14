import {
  BarChart3,
  Braces,
  Cloud,
  Code2,
  Cpu,
  Database,
  Globe,
  Layers,
  Layout,
  Network,
  Palette,
  PenTool,
  Server,
  Shuffle,
  Sparkles,
  Terminal,
  Users,
} from 'lucide-react'

export const JOB_ROLES = [
  { id: 'mern', label: 'MERN Stack Developer', category: 'Full Stack', icon: Layers },
  { id: 'react', label: 'React Developer', category: 'Frontend', icon: Code2 },
  { id: 'node', label: 'Node.js Developer', category: 'Backend', icon: Server },
  { id: 'fullstack', label: 'Full Stack Developer', category: 'Full Stack', icon: Globe },
  { id: 'frontend', label: 'Frontend Developer', category: 'Frontend', icon: Layout },
  { id: 'backend', label: 'Backend Developer', category: 'Backend', icon: Database },
  { id: 'python', label: 'Python Developer', category: 'Engineering', icon: Terminal },
  { id: 'java', label: 'Java Developer', category: 'Engineering', icon: Cpu },
  { id: 'swe', label: 'Software Engineer', category: 'Engineering', icon: Braces },
  { id: 'data', label: 'Data Analyst', category: 'Data', icon: BarChart3 },
  { id: 'devops', label: 'DevOps Engineer', category: 'Infrastructure', icon: Cloud },
  { id: 'uiux', label: 'UI/UX Designer', category: 'Design', icon: Palette },
  { id: 'custom', label: 'Custom Role', category: 'Custom', icon: PenTool },
]

export const EXPERIENCE_LEVELS = [
  {
    value: 'Fresher',
    label: 'Fresher',
    range: '0–1 year',
    hint: 'Core fundamentals, academic projects, and learning agility.',
  },
  {
    value: 'Junior',
    label: 'Junior',
    range: '1–2 years',
    hint: 'Production workflows, bug fixing, and guided feature delivery.',
  },
  {
    value: 'Intermediate',
    label: 'Intermediate',
    range: '2–4 years',
    hint: 'Autonomous ownership, architecture trade-offs, and debugging.',
  },
  {
    value: 'Senior',
    label: 'Senior',
    range: '5+ years',
    hint: 'System scalability, mentorship, and cross-team technical leadership.',
  },
]

export const INTERVIEW_TYPES = [
  {
    value: 'HR',
    slug: 'hr',
    label: 'HR Interview',
    description: 'Career narrative, culture alignment, motivation, and expectations.',
    icon: Users,
  },
  {
    value: 'Technical',
    slug: 'technical',
    label: 'Technical Interview',
    description: 'Stack depth, APIs, databases, runtime internals, and debugging.',
    icon: Terminal,
  },
  {
    value: 'Behavioural',
    slug: 'behavioural',
    label: 'Behavioural Interview',
    description: 'STAR-method leadership, conflict resolution, and ownership stories.',
    icon: Sparkles,
  },
  {
    value: 'Coding',
    slug: 'coding',
    label: 'Coding Interview',
    description: 'Data structures, algorithms, edge cases, and complexity analysis.',
    icon: Code2,
  },
  {
    value: 'System Design',
    slug: 'system-design',
    label: 'System Design Interview',
    description: 'Distributed architecture, caching, queues, and data partitioning.',
    icon: Network,
  },
  {
    value: 'Mixed',
    slug: 'mixed',
    label: 'Mixed Interview',
    description: 'Balanced blend of technical depth, coding logic, and behavioural prompts.',
    icon: Shuffle,
  },
]

export const DIFFICULTY_LEVELS = [
  {
    value: 'Easy',
    label: 'Easy',
    explanation: 'Foundational concepts, clear definitions, and supportive follow-ups.',
    badgeTone: 'success',
  },
  {
    value: 'Medium',
    label: 'Medium',
    explanation: 'Realistic day-to-day engineering scenarios and practical trade-offs.',
    badgeTone: 'isolated',
  },
  {
    value: 'Hard',
    label: 'Hard',
    explanation: 'Deep edge cases, bottleneck analysis, and multi-layered constraints.',
    badgeTone: 'warning',
  },
  {
    value: 'Expert',
    label: 'Expert',
    explanation: 'Staff-level ambiguity, high-scale design, and rigorous probing.',
    badgeTone: 'danger',
  },
]

export const DURATION_OPTIONS = [10, 20, 30, 45]

export const QUESTION_COUNT_OPTIONS = [5, 10, 15, 20]

export const LANGUAGE_OPTIONS = [
  { value: 'English', label: 'English', region: 'Global' },
  { value: 'Tamil', label: 'Tamil', region: 'தமிழ்' },
  { value: 'Hindi', label: 'Hindi', region: 'हिन्दी' },
]

export const PERSONALITY_OPTIONS = [
  {
    value: 'Friendly Mentor',
    label: 'Friendly Mentor',
    description: 'Warm, encouraging wording with helpful guidance and supportive feedback.',
  },
  {
    value: 'Professional Recruiter',
    label: 'Professional Recruiter',
    description: 'Neutral, structured corporate pacing focused on clarity and role fit.',
  },
  {
    value: 'Strict Technical Interviewer',
    label: 'Strict Technical Interviewer',
    description: 'Direct, high-bar probing on edge cases, trade-offs, and precision.',
  },
  {
    value: 'Supportive Coach',
    label: 'Supportive Coach',
    description: 'Motivating, growth-focused tone that reinforces confidence and next steps.',
  },
]

export const MAX_RESUME_BYTES = 5 * 1024 * 1024
export const MAX_JOB_DESCRIPTION_CHARS = 4000

export const DEFAULT_SETUP_STATE = {
  selectedRolePreset: 'MERN Stack Developer',
  customRole: '',
  experience: 'Fresher',
  interviewType: 'Technical',
  difficulty: 'Medium',
  duration: 20,
  questionCount: 10,
  language: 'English',
  personality: 'Professional Recruiter',
  jobDescription: '',
  resume: null,
}

export function categorySlugToType(slug) {
  if (!slug) return null
  const normalized = slug.toLowerCase().trim()
  const match = INTERVIEW_TYPES.find(
    (item) => item.slug === normalized || item.value.toLowerCase() === normalized
  )
  return match ? match.value : null
}
