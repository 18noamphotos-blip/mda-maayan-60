/**
 * Automated MDA Course 60 Material Ingestion & Sync Pipeline
 * ----------------------------------------------------------
 * 1. Reads new or modified study files from:
 *    - Google Drive folder (when GOOGLE_DRIVE_FOLDER_ID + GOOGLE_SERVICE_ACCOUNT_JSON are set)
 *    - Local `./materials/` directory (PDF, DOCX, TXT, MD, JPG, PNG, and `.url` Google Docs shortcuts)
 * 2. Tracks content hashes in `data/sync-manifest.json` so only NEW or UPDATED files are sent to Gemini.
 * 3. Uses the official `@google/genai` SDK (`interactions.create` + `gemini-4-hydrogen`) with
 *    Structured JSON Output to classify each file into an MDA Course 60 topic (or create a new topic)
 *    and merge summaries, quick cheat-sheets, flashcards, bite-sized quizzes, and glossary terms.
 * 4. Writes the updated live database to `public/data/study-data.json`.
 */

import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { GoogleGenAI } from '@google/genai';
import { google } from 'googleapis';
import mammoth from 'mammoth';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const STUDY_DATA_PATH = path.join(ROOT, 'public', 'data', 'study-data.json');
const MANIFEST_PATH = path.join(ROOT, 'data', 'sync-manifest.json');
const LOCAL_MATERIALS_DIR = path.join(ROOT, 'materials');
const GEMINI_MODELS = process.env.GEMINI_MODEL
  ? [process.env.GEMINI_MODEL]
  : ['gemini-4-hydrogen', 'gemini-3.5-flash-lite', 'gemini-3.1-flash-lite'];

const SUPPORTED_EXT = new Set(['.pdf', '.docx', '.txt', '.md', '.jpg', '.jpeg', '.png', '.webp', '.url']);

const RESPONSE_SCHEMA = {
  type: 'object',
  properties: {
    action: {
      type: 'string',
      enum: ['merge_existing', 'create_new', 'glossary_only'],
    },
    targetTopicId: { type: 'string' },
    newTopicMeta: {
      type: 'object',
      properties: {
        title: { type: 'string' },
        shortTitle: { type: 'string' },
        subtitle: { type: 'string' },
        icon: {
          type: 'string',
          enum: ['dna', 'heart-pulse', 'stethoscope', 'shield-alert', 'brain', 'heart', 'wind', 'activity'],
        },
        accentColor: { type: 'string' },
        estimatedMinutes: { type: 'number' },
      },
    },
    quickSummaryUpdates: {
      type: 'object',
      properties: {
        keyNumbers: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              label: { type: 'string' },
              value: { type: 'string' },
              emphasis: { type: 'boolean' },
            },
            required: ['label', 'value'],
          },
        },
        mustRemember: { type: 'array', items: { type: 'string' } },
        mnemonics: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              code: { type: 'string' },
              meaning: { type: 'string' },
            },
            required: ['code', 'meaning'],
          },
        },
      },
    },
    newSections: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          id: { type: 'string' },
          heading: { type: 'string' },
          badge: { type: 'string' },
          body: { type: 'string' },
          simpleExplain: { type: 'string' },
          bullets: { type: 'array', items: { type: 'string' } },
          table: {
            type: 'object',
            properties: {
              headers: { type: 'array', items: { type: 'string' } },
              rows: { type: 'array', items: { type: 'array', items: { type: 'string' } } },
            },
          },
          highlight: {
            type: 'object',
            properties: {
              type: { type: 'string', enum: ['exam', 'warning', 'mnemonic', 'tip'] },
              title: { type: 'string' },
              text: { type: 'string' },
            },
          },
        },
        required: ['id', 'heading'],
      },
    },
    newFlashcards: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          front: { type: 'string' },
          back: { type: 'string' },
          tag: { type: 'string' },
        },
        required: ['front', 'back'],
      },
    },
    newQuizQuestions: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          question: { type: 'string' },
          options: { type: 'array', items: { type: 'string' } },
          correctIndex: { type: 'number' },
          explanation: { type: 'string' },
          difficulty: { type: 'string', enum: ['easy', 'medium', 'exam'] },
        },
        required: ['question', 'options', 'correctIndex', 'explanation', 'difficulty'],
      },
    },
    newCases: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          title: { type: 'string' },
          dispatchCall: { type: 'string' },
          clues: { type: 'array', items: { type: 'string' } },
          suspectQuestion: { type: 'string' },
          suspectOptions: { type: 'array', items: { type: 'string' } },
          suspectCorrectIndex: { type: 'number' },
          suspectExplanation: { type: 'string' },
          actionQuestion: { type: 'string' },
          actionOptions: { type: 'array', items: { type: 'string' } },
          actionCorrectIndex: { type: 'number' },
          actionExplanation: { type: 'string' },
          simpleTakeaway: { type: 'string' },
        },
        required: [
          'title',
          'dispatchCall',
          'suspectQuestion',
          'suspectOptions',
          'suspectCorrectIndex',
          'suspectExplanation',
          'actionQuestion',
          'actionOptions',
          'actionCorrectIndex',
          'actionExplanation',
          'simpleTakeaway',
        ],
      },
    },
    newGlossaryTerms: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          term: { type: 'string' },
          english: { type: 'string' },
          definition: { type: 'string' },
          category: { type: 'string' },
        },
        required: ['term', 'definition', 'category'],
      },
    },
  },
  required: ['action', 'targetTopicId'],
};

function sha256(buf) {
  return crypto.createHash('sha256').update(buf).digest('hex');
}

function cleanDisplayName(name) {
  return String(name || '')
    .replace(/[\u200e\u200f\u202a-\u202e\u2066-\u2069]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

async function readJsonSafe(filePath, fallback) {
  try {
    return JSON.parse(await fs.readFile(filePath, 'utf8'));
  } catch {
    return fallback;
  }
}

function getMimeType(filename) {
  const ext = path.extname(filename).toLowerCase();
  if (ext === '.pdf') return 'application/pdf';
  if (ext === '.jpg' || ext === '.jpeg') return 'image/jpeg';
  if (ext === '.png') return 'image/png';
  if (ext === '.webp') return 'image/webp';
  if (ext === '.docx') return 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
  return 'text/plain';
}

function createDriveClient() {
  const rawCreds = process.env.GOOGLE_SERVICE_ACCOUNT_JSON;
  if (!rawCreds) return null;
  const credentials = JSON.parse(rawCreds);
  const auth = new google.auth.GoogleAuth({
    credentials,
    scopes: ['https://www.googleapis.com/auth/drive.readonly'],
  });
  return google.drive({ version: 'v3', auth });
}

async function collectDriveItems(drive, folderId) {
  const items = [];
  const res = await drive.files.list({
    q: `'${folderId}' in parents and trashed = false`,
    fields: 'files(id, name, mimeType, modifiedTime, md5Checksum)',
    pageSize: 100,
  });

  for (const file of res.data.files || []) {
    if (file.mimeType === 'application/vnd.google-apps.folder') continue;

    if (file.mimeType === 'application/vnd.google-apps.document') {
      const exported = await drive.files.export(
        { fileId: file.id, mimeType: 'text/plain' },
        { responseType: 'arraybuffer' },
      );
      const buffer = Buffer.from(exported.data);
      items.push({
        sourceKey: `gdrive:${file.id}`,
        name: `${file.name} (Google Doc)`,
        mimeType: 'text/plain',
        buffer,
        hash: sha256(buffer),
      });
    } else if (
      file.mimeType === 'application/pdf' ||
      file.mimeType?.startsWith('image/') ||
      file.mimeType === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' ||
      file.mimeType === 'text/plain'
    ) {
      const dl = await drive.files.get(
        { fileId: file.id, alt: 'media' },
        { responseType: 'arraybuffer' },
      );
      const buffer = Buffer.from(dl.data);
      items.push({
        sourceKey: `gdrive:${file.id}`,
        name: file.name,
        mimeType: file.mimeType,
        buffer,
        hash: file.md5Checksum || sha256(buffer),
      });
    }
  }
  return items;
}

async function collectLocalItems(drive) {
  const items = [];
  try {
    const entries = await fs.readdir(LOCAL_MATERIALS_DIR, { withFileTypes: true });
    for (const entry of entries) {
      if (!entry.isFile()) continue;
      if (entry.name.toLowerCase() === 'readme.md') continue;
      const ext = path.extname(entry.name).toLowerCase();
      if (!SUPPORTED_EXT.has(ext)) continue;

      const fullPath = path.join(LOCAL_MATERIALS_DIR, entry.name);
      if (ext === '.url') {
        const text = await fs.readFile(fullPath, 'utf8');
        const match = text.match(/docs\.google\.com\/document\/d\/([a-zA-Z0-9_-]+)/);
        if (match && drive) {
          const docId = match[1];
          const exported = await drive.files.export(
            { fileId: docId, mimeType: 'text/plain' },
            { responseType: 'arraybuffer' },
          );
          const buffer = Buffer.from(exported.data);
          items.push({
            sourceKey: `gdoc-url:${docId}`,
            name: `${entry.name} (Google Doc)`,
            mimeType: 'text/plain',
            buffer,
            hash: sha256(buffer),
          });
        }
        continue;
      }

      const buffer = await fs.readFile(fullPath);
      const displayName = cleanDisplayName(entry.name);
      items.push({
        sourceKey: `local:${displayName}`,
        name: displayName,
        mimeType: getMimeType(entry.name),
        buffer,
        hash: sha256(buffer),
      });
    }
  } catch {
    // materials/ directory is optional
  }
  return items;
}

async function buildGeminiInput(item, db) {
  const topicCatalog = db.topics.map((t) => ({
    id: t.id,
    title: t.title,
    subtitle: t.subtitle,
    existingSections: (t.fullSummary || []).map((s) => s.heading),
  }));

  const prompt = [
    'אתה מומחה להדרכת קורס 60 של מגן דוד אדום (מד"א) בישראל, שבונה תוכן לימודי מקיף, מדויק ונגיש לנערה בת 14 (מעיין, כיתת היפוקסמיה).',
    'כללי ברזל:',
    '1. כתוב בעברית תקנית, צחה ומדויקת בלבד (אסור לערבב אותיות בשפות זרות כמו ערבית; מונחים רפואיים באנגלית בסוגריים מותרים), ללא שמות מלאים של מדריכים, ולפי החומר בקובץ ופרוטוקולי מד"א קורס 60 בלבד — אל תמציא מידע רפואי שלא מופיע בקובץ.',
    '2. קבלת החלטת קטלוג חכמה:',
    '   - אם הקובץ שייך לנושא קיים באתר (כמו מחלות לב ← המערכת הקרדיווסקולרית) — בחר action="merge_existing" עם ה-targetTopicId הקיים, ובדוק את existingSections כדי שלא לשכפל חומר שכבר קיים אלא לעבות את הקטגוריה בכל החומר החדש שלא היה בה קודם!',
    '   - רק אם מדובר בנושא חדש לגמרי בקורס שאין לו קטגוריה מתאימה — בחר action="create_new" ותן כותרת נקייה וברורה (בלי המילה "מערך" או שם המדריכה בכותרת).',
    '   - אם זה קובץ מושגים בלבד — בחר action="glossary_only".',
    '3. כיסוי מלא ומעמיק לבחינה — אל תדחס מצגת שלמה ל-1-2 כרטיסים קצרים! חלק את כל החומר החדש שבקובץ ל-3 עד 6 סעיפי סיכום מלאים (newSections) כך שכל שקופית/נושא מרכזי בקובץ יקבל ביטוי מלא: הגדרות ומנגנונים, גורמי סיכון, טבלאות השוואה (בשדה table כשיש השוואה בקובץ!), סימנים וסימפטומים, אוכלוסיות מיוחדות, אבחנה, סכנות, ותרופות/פרוטוקול טיפול מד"א.',
    '4. הפק בנוסף: מספרים חשובים ונקודות ברזל חדשות לתקציר (quickSummaryUpdates), 6-10 כרטיסיות שינון (newFlashcards), 5-8 שאלות בוחן ברמת מבחן עם 4 אפשרויות והסבר מדויק (newQuizQuestions), ומושגים חדשים למילון (newGlossaryTerms).',
    '5. שפה בגובה העיניים: בכל סעיף ב-newSections חובה למלא גם simpleExplain — הסבר קצר וחם בעברית פשוטה עם דימוי יומיומי שמתאים לנערה בת 14 ועוזר לזכור את המנגנון בלי לפגוע בדיוק הרפואי!',
    '6. סימולציית "קריאה ל-101" (newCases): חובה ליצור 2 מקרי שטח מציאותיים קצרים המבוססים רק על החומר בקובץ, כל אחד עם 2 שלבים: שלב 1 ("למה חושדים?" + 4 אפשרויות + הסבר), שלב 2 ("מה הטיפול הנכון במד"א?" + 4 אפשרויות + הסבר), רמזים קצרים (clues), ו-simpleTakeaway ("בגובה העיניים — מה לזכור מהמקרה").',
    `שם הקובץ החדש: ${item.name}`,
    `קטלוג הנושאים הקיימים באתר (כולל כותרות הפרקים שכבר קיימים בכל נושא): ${JSON.stringify(topicCatalog)}`,
  ].join('\n');

  if (item.mimeType === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document') {
    const extracted = await mammoth.extractRawText({ buffer: item.buffer });
    return `${prompt}\n\nתוכן המסמך:\n${extracted.value}`;
  }

  if (item.mimeType === 'text/plain') {
    return `${prompt}\n\nתוכן המסמך:\n${item.buffer.toString('utf8')}`;
  }

  const base64Data = item.buffer.toString('base64');
  if (item.mimeType.startsWith('image/')) {
    return [
      { type: 'text', text: prompt },
      { type: 'image', mime_type: item.mimeType, data: base64Data },
    ];
  }

  // PDF document input
  return [
    { type: 'text', text: prompt },
    { type: 'document', mime_type: 'application/pdf', data: base64Data },
  ];
}

function mergeDeltaIntoDb(db, delta, sourceName) {
  let topic = db.topics.find((t) => t.id === delta.targetTopicId);

  if (!topic && delta.action === 'create_new' && delta.newTopicMeta) {
    topic = {
      id: delta.targetTopicId,
      order: db.topics.length + 1,
      title: delta.newTopicMeta.title || delta.targetTopicId,
      shortTitle: delta.newTopicMeta.shortTitle || delta.newTopicMeta.title || delta.targetTopicId,
      subtitle: delta.newTopicMeta.subtitle || 'חומר לימוד חדש מקורס 60',
      icon: delta.newTopicMeta.icon || 'activity',
      accentColor: delta.newTopicMeta.accentColor || '#DC1F26',
      estimatedMinutes: delta.newTopicMeta.estimatedMinutes || 8,
      sources: ['סיכום שיעור מעודכן'],
      quickSummary: {
        intro: delta.newTopicMeta.subtitle || '',
        keyNumbers: [],
        mustRemember: [],
        mnemonics: [],
      },
      fullSummary: [],
      flashcards: [],
      quiz: [],
      cases: [],
    };
    db.topics.push(topic);
  }

  if (topic) {
    const publicSourceLabel = 'סיכום שיעור מעודכן';
    if (!topic.sources.includes(publicSourceLabel)) {
      topic.sources.push(publicSourceLabel);
    }

    if (delta.quickSummaryUpdates?.keyNumbers?.length) {
      const existingLabels = new Set(topic.quickSummary.keyNumbers.map((k) => k.label));
      for (const kn of delta.quickSummaryUpdates.keyNumbers) {
        if (!existingLabels.has(kn.label)) {
          topic.quickSummary.keyNumbers.push(kn);
        }
      }
    }

    if (delta.quickSummaryUpdates?.mustRemember?.length) {
      const existing = new Set(topic.quickSummary.mustRemember);
      for (const m of delta.quickSummaryUpdates.mustRemember) {
        if (!existing.has(m)) topic.quickSummary.mustRemember.push(m);
      }
    }

    if (delta.quickSummaryUpdates?.mnemonics?.length) {
      topic.quickSummary.mnemonics = topic.quickSummary.mnemonics || [];
      const existingCodes = new Set(topic.quickSummary.mnemonics.map((m) => m.code));
      for (const mn of delta.quickSummaryUpdates.mnemonics) {
        if (!existingCodes.has(mn.code)) topic.quickSummary.mnemonics.push(mn);
      }
    }

    if (delta.newSections?.length) {
      const existingHeadings = new Set(topic.fullSummary.map((s) => s.heading));
      for (const sec of delta.newSections) {
        if (!existingHeadings.has(sec.heading)) {
          topic.fullSummary.push({
            ...sec,
            id: `${topic.id}-auto-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          });
        }
      }
    }

    if (delta.newFlashcards?.length) {
      const existingFronts = new Set(topic.flashcards.map((c) => c.front));
      for (const fc of delta.newFlashcards) {
        if (!existingFronts.has(fc.front)) {
          topic.flashcards.push({
            id: `fc-${topic.id}-auto-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
            topicId: topic.id,
            front: fc.front,
            back: fc.back,
            tag: fc.tag || 'עדכון חדש',
          });
        }
      }
    }

    if (delta.newQuizQuestions?.length) {
      const existingQs = new Set(topic.quiz.map((q) => q.question));
      for (const q of delta.newQuizQuestions) {
        if (!existingQs.has(q.question) && Array.isArray(q.options) && q.options.length >= 2) {
          topic.quiz.push({
            id: `q-${topic.id}-auto-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
            topicId: topic.id,
            question: q.question,
            options: q.options,
            correctIndex: Math.min(Math.max(0, q.correctIndex), q.options.length - 1),
            explanation: q.explanation,
            difficulty: q.difficulty || 'medium',
          });
        }
      }
    }

    if (delta.newCases?.length) {
      topic.cases = topic.cases || [];
      const existingTitles = new Set(topic.cases.map((c) => c.title.trim()));
      for (const c of delta.newCases) {
        const cleanTitle = String(c.title || '').trim();
        if (
          !cleanTitle ||
          existingTitles.has(cleanTitle) ||
          !Array.isArray(c.suspectOptions) ||
          c.suspectOptions.length < 2 ||
          !Array.isArray(c.actionOptions) ||
          c.actionOptions.length < 2
        ) {
          continue;
        }
        topic.cases.push({
          id: `case-${topic.id}-auto-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          topicId: topic.id,
          title: cleanTitle,
          dispatchCall: c.dispatchCall,
          clues: Array.isArray(c.clues) ? c.clues : [],
          suspectQuestion: c.suspectQuestion,
          suspectOptions: c.suspectOptions,
          suspectCorrectIndex: Math.min(
            Math.max(0, c.suspectCorrectIndex),
            c.suspectOptions.length - 1,
          ),
          suspectExplanation: c.suspectExplanation,
          actionQuestion: c.actionQuestion,
          actionOptions: c.actionOptions,
          actionCorrectIndex: Math.min(
            Math.max(0, c.actionCorrectIndex),
            c.actionOptions.length - 1,
          ),
          actionExplanation: c.actionExplanation,
          simpleTakeaway: c.simpleTakeaway,
        });
        existingTitles.add(cleanTitle);
      }
    }
  }

  if (delta.newGlossaryTerms?.length) {
    const existingTerms = new Set(db.glossary.map((g) => g.term.trim()));
    for (const term of delta.newGlossaryTerms) {
      if (!existingTerms.has(term.term.trim())) {
        db.glossary.push({
          id: `g-auto-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          term: term.term,
          english: term.english,
          definition: term.definition,
          topicId: topic?.id || 'intro-anatomy',
          category: term.category || 'מושגים חדשים',
        });
        existingTerms.add(term.term.trim());
      }
    }
  }
}

async function main() {
  const db = await readJsonSafe(STUDY_DATA_PATH, null);
  if (!db) {
    console.error('Missing public/data/study-data.json. Run seed export first.');
    process.exit(1);
  }

  const manifest = await readJsonSafe(MANIFEST_PATH, { files: {} });
  const drive = createDriveClient();
  const folderId = process.env.GOOGLE_DRIVE_FOLDER_ID;

  const discovered = [];
  if (drive && folderId) {
    console.log(`Scanning Google Drive folder: ${folderId}`);
    discovered.push(...(await collectDriveItems(drive, folderId)));
  } else {
    console.log('Google Drive secrets not configured — scanning local ./materials folder only.');
  }

  // Also check live shared Google Docs (e.g. class glossary doc) if configured
  const liveDocIds = (process.env.LIVE_GOOGLE_DOCS_IDS || '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
  if (drive && liveDocIds.length > 0) {
    for (const docId of liveDocIds) {
      try {
        const meta = await drive.files.get({ fileId: docId, fields: 'name' });
        const exported = await drive.files.export(
          { fileId: docId, mimeType: 'text/plain' },
          { responseType: 'arraybuffer' },
        );
        const buffer = Buffer.from(exported.data);
        discovered.push({
          sourceKey: `live-gdoc:${docId}`,
          name: `${meta.data.name || docId} (Google Doc מתעדכן)`,
          mimeType: 'text/plain',
          buffer,
          hash: sha256(buffer),
        });
      } catch (e) {
        console.warn(`Could not read live Google Doc ${docId}:`, e.message);
      }
    }
  }

  discovered.push(...(await collectLocalItems(drive)));

  const changedItems = discovered.filter(
    (item) => manifest.files[item.sourceKey]?.hash !== item.hash,
  );

  if (changedItems.length === 0) {
    console.log('All study materials are already up to date. Zero Gemini tokens spent.');
    return;
  }

  const hasPrimaryKey = Boolean(process.env.GEMINI_API_KEY?.trim());
  const hasAltKey = Boolean(process.env.MADAKEYGEMINI?.trim());
  const apiKey = (
    process.env.GEMINI_API_KEY ||
    process.env.MADAKEYGEMINI ||
    process.env.GOOGLE_API_KEY ||
    ''
  ).trim();
  console.log(`Gemini key check -> GEMINI_API_KEY=${hasPrimaryKey}, MADAKEYGEMINI=${hasAltKey}`);
  if (!apiKey) {
    console.error(
      `ERROR: Found ${changedItems.length} new/updated file(s) in materials/, but both GEMINI_API_KEY and MADAKEYGEMINI are empty!`,
    );
    process.exit(1);
  }

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function isTransientGeminiError(err) {
  const status = err?.statusCode || err?.status || err?.rawResponse?.status;
  const code = String(err?.error?.code || err?.data$?.error?.code || '').toLowerCase();
  const msg = String(err?.message || err?.error?.message || '').toLowerCase();
  return (
    status === 429 ||
    status === 500 ||
    status === 502 ||
    status === 503 ||
    status === 504 ||
    code === 'service_unavailable' ||
    code === 'resource_exhausted' ||
    code === 'internal' ||
    msg.includes('high demand') ||
    msg.includes('overloaded') ||
    msg.includes('unavailable') ||
    msg.includes('rate limit')
  );
}

function getRetryDelayMs(err, attempt) {
  const headerVal = err?.rawResponse?.headers?.get?.('retry-after');
  const parsedSec = Number(headerVal);
  if (Number.isFinite(parsedSec) && parsedSec > 0) {
    return Math.min(parsedSec, 35) * 1000;
  }
  return Math.min(15 * attempt, 35) * 1000;
}

async function createInteractionWithRetry(ai, input, itemName, startModelIndex = 0) {
  let lastErr;
  for (let i = startModelIndex; i < GEMINI_MODELS.length; i++) {
    const model = GEMINI_MODELS[i];
    for (let attempt = 1; attempt <= 2; attempt++) {
      try {
        console.log(`  -> Calling ${model} (attempt ${attempt}/2) for ${itemName}...`);
        const interaction = await ai.interactions.create({
          model,
          input,
          response_format: {
            type: 'text',
            mime_type: 'application/json',
            schema: RESPONSE_SCHEMA,
          },
        });
        return { interaction, model, modelIndex: i };
      } catch (err) {
        lastErr = err;
        const status = err?.statusCode || err?.status || err?.rawResponse?.status || 'unknown';
        const transient = isTransientGeminiError(err);
        console.warn(
          `  -> ${model} attempt ${attempt} failed (status=${status}, transient=${transient}): ${err?.error?.message || err?.message || err}`,
        );
        if (!transient) {
          throw err;
        }
        if (attempt < 2) {
          const delayMs = getRetryDelayMs(err, attempt);
          console.log(`  -> Waiting ${Math.round(delayMs / 1000)}s before retry...`);
          await sleep(delayMs);
        }
      }
    }
    console.warn(`  -> Switching from ${model} to next fallback model due to temporary high demand...`);
  }
  throw lastErr;
}

async function saveState(db, manifest) {
  await fs.mkdir(path.dirname(STUDY_DATA_PATH), { recursive: true });
  await fs.mkdir(path.dirname(MANIFEST_PATH), { recursive: true });
  await fs.writeFile(STUDY_DATA_PATH, JSON.stringify(db, null, 2), 'utf8');
  await fs.writeFile(MANIFEST_PATH, JSON.stringify(manifest, null, 2), 'utf8');
}

  const ai = new GoogleGenAI({ apiKey });
  let updatedCount = 0;
  let preferredModelIndex = 0;

  for (const item of changedItems) {
    console.log(`Processing: ${item.name} (${item.buffer.length} bytes)`);
    const input = await buildGeminiInput(item, db);
    const {
      interaction,
      model: usedModel,
      modelIndex,
    } = await createInteractionWithRetry(ai, input, item.name, preferredModelIndex);
    preferredModelIndex = modelIndex;

    let rawText = interaction.output_text || '';
    if (!rawText && Array.isArray(interaction.steps)) {
      const texts = [];
      for (const step of interaction.steps) {
        if (step.type === 'model_output' && Array.isArray(step.content)) {
          for (const part of step.content) {
            if (part.type === 'text' && part.text) texts.push(part.text);
          }
        }
      }
      rawText = texts.join('');
    }

    rawText = rawText.trim().replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/i, '').trim();
    if (!rawText) {
      throw new Error(
        `Empty Gemini output for ${item.name} via ${usedModel} (status=${interaction.status || 'unknown'}).`,
      );
    }

    const delta = JSON.parse(rawText);
    const isNew = delta.action === 'create_new' && !db.topics.some((t) => t.id === delta.targetTopicId);
    mergeDeltaIntoDb(db, delta, item.name);
    console.log(
      `  -> Smart Catalog (${usedModel}): ${delta.action} (${isNew ? 'CREATED NEW TOPIC' : 'ENRICHED EXISTING'}) -> ${delta.targetTopicId}`,
    );

    manifest.files[item.sourceKey] = {
      name: item.name,
      hash: item.hash,
      processedAt: new Date().toISOString(),
    };
    updatedCount++;

    db.lastUpdated = new Date().toISOString();
    db.sourceFilesCount = Math.max(db.sourceFilesCount, Object.keys(manifest.files).length);
    await saveState(db, manifest);
  }

  if (updatedCount > 0) {
    console.log(`Successfully synced ${updatedCount} new/updated file(s) into study-data.json!`);
  }
}

main().catch((err) => {
  console.error('Sync failed:', err);
  process.exit(1);
});
