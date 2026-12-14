import type { StudyDatabase } from '../types/study';
import { TOPICS_PART_1 } from './topicsPart1';
import { TOPICS_PART_2 } from './topicsPart2';
import { GLOSSARY_TERMS } from './glossary';

export const SEED_STUDY_DATABASE: StudyDatabase = {
  courseName: 'קורס 60 — מגישי עזרה ראשונה',
  className: 'כיתת היפוקסמיה 2026–2027',
  studentName: 'מעיין',
  lastUpdated: '2026-12-14T18:00:00+02:00',
  sourceFilesCount: 18,
  topics: [...TOPICS_PART_1, ...TOPICS_PART_2].sort((a, b) => a.order - b.order),
  glossary: GLOSSARY_TERMS,
};
