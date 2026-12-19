export type TopicIconName =
  | 'dna'
  | 'heart-pulse'
  | 'stethoscope'
  | 'shield-alert'
  | 'brain'
  | 'heart'
  | 'wind'
  | 'activity';

export interface SummarySection {
  id: string;
  heading: string;
  badge?: string;
  body?: string;
  simpleExplain?: string;
  bullets?: string[];
  highlight?: {
    type: 'exam' | 'warning' | 'mnemonic' | 'tip';
    title: string;
    text: string;
  };
  table?: {
    headers: string[];
    rows: string[][];
  };
  image?: {
    src: string;
    caption: string;
  };
}

export interface CheatSheetItem {
  label: string;
  value: string;
  emphasis?: boolean;
}

export interface Flashcard {
  id: string;
  topicId: string;
  front: string;
  back: string;
  tag?: string;
}

export interface QuizQuestion {
  id: string;
  topicId: string;
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
  difficulty: 'easy' | 'medium' | 'exam';
}

export interface FieldCase {
  id: string;
  topicId: string;
  title: string;
  dispatchCall: string;
  clues?: string[];
  suspectQuestion: string;
  suspectOptions: string[];
  suspectCorrectIndex: number;
  suspectExplanation: string;
  actionQuestion: string;
  actionOptions: string[];
  actionCorrectIndex: number;
  actionExplanation: string;
  simpleTakeaway: string;
}

export interface StudyTopic {
  id: string;
  order: number;
  title: string;
  shortTitle: string;
  subtitle: string;
  icon: TopicIconName;
  accentColor: string;
  estimatedMinutes: number;
  sources: string[];
  quickSummary: {
    intro: string;
    keyNumbers: CheatSheetItem[];
    mustRemember: string[];
    mnemonics?: { code: string; meaning: string }[];
  };
  fullSummary: SummarySection[];
  flashcards: Flashcard[];
  quiz: QuizQuestion[];
  cases?: FieldCase[];
}

export interface GlossaryTerm {
  id: string;
  term: string;
  english?: string;
  definition: string;
  topicId: string;
  category: string;
}

export interface StudyDatabase {
  courseName: string;
  className: string;
  studentName: string;
  lastUpdated: string;
  sourceFilesCount: number;
  topics: StudyTopic[];
  glossary: GlossaryTerm[];
}

export type CardStatus = 'known' | 'review';

export interface QuizHistoryEntry {
  date: string;
  topicId: string;
  score: number;
  total: number;
}

export interface StudyProgress {
  cardStatus: Record<string, CardStatus>;
  wrongQuestionIds: string[];
  correctQuestionIds: string[];
  completedTopicSummaries: string[];
  streakDays: number;
  lastActiveDate: string | null;
  totalSessionsCompleted: number;
  quizHistory: QuizHistoryEntry[];
}
