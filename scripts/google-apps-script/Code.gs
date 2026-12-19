/**
 * Google Apps Script Bridge — MDA Course 60 (Maayan)
 * --------------------------------------------------
 * Paste this file into https://script.google.com (under your Drive owner account)
 *
 * Security:
 *   - ZERO secrets (PIN, GitHub Token, Folder ID) are stored in the public website or repo.
 *   - Server-side brute-force lockout: 5 wrong PIN attempts -> 15-minute lockout (CacheService).
 *   - Server-side file size limit: 14 MB max per upload.
 *
 * Required Script Properties (Project Settings -> Script Properties):
 *   1. SYNC_PIN        = <6-8+ character secret PIN/passcode>
 *   2. GITHUB_TOKEN    = <Fine-Grained PAT for mda-maayan-60 (Contents: Read & Write)>
 *   3. DRIVE_FOLDER_ID = <Private Google Drive Folder ID>
 * Optional Script Property:
 *   4. LIVE_GDOC_ID    = <Live Class Glossary Google Doc ID>
 */

const GITHUB_OWNER = '18noamphotos-blip';
const GITHUB_REPO = 'mda-maayan-60';
const GITHUB_BRANCH = 'main';

const MAX_UPLOAD_BYTES = 14 * 1024 * 1024; // 14 MB
const MAX_FAILED_ATTEMPTS = 5;
const LOCKOUT_SECONDS = 15 * 60; // 15 minutes
const LOCKOUT_KEY = 'PIN_LOCKED_UNTIL';
const FAIL_COUNT_KEY = 'PIN_FAIL_COUNT';

const SUPPORTED_MIMES = {
  'application/pdf': '.pdf',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document': '.docx',
  'text/plain': '.txt',
  'text/markdown': '.md',
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
  'application/vnd.google-apps.document': '.pdf',
  'application/vnd.google-apps.presentation': '.pdf',
  'application/vnd.google-apps.spreadsheet': '.pdf',
};

function getConfig_() {
  const props = PropertiesService.getScriptProperties();
  return {
    pin: (props.getProperty('SYNC_PIN') || '').trim(),
    githubToken: (props.getProperty('GITHUB_TOKEN') || '').trim(),
    folderId: (props.getProperty('DRIVE_FOLDER_ID') || '').trim(),
    liveGdocId: (props.getProperty('LIVE_GDOC_ID') || '').trim(),
    props: props,
  };
}

function jsonResponse_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(
    ContentService.MimeType.JSON,
  );
}

function doGet() {
  return jsonResponse_({ ok: true, service: 'MDA-60-Sync-Bridge' });
}

function doPost(e) {
  try {
    const cfg = getConfig_();
    if (!cfg.pin || !cfg.githubToken || !cfg.folderId) {
      return jsonResponse_({
        ok: false,
        error: 'הגשר עדיין לא הוגדר במלואו (ודאו ש-SYNC_PIN, GITHUB_TOKEN ו-DRIVE_FOLDER_ID שמורים ב-Script Properties).',
      });
    }

    const cache = CacheService.getScriptCache();
    const lockedUntil = Number(cache.get(LOCKOUT_KEY) || '0');
    if (lockedUntil && Date.now() < lockedUntil) {
      const minsLeft = Math.max(1, Math.ceil((lockedUntil - Date.now()) / 60000));
      return jsonResponse_({
        ok: false,
        error: 'בוצעו יותר מדי ניסיונות שגויים. נסי שוב בעוד ' + minsLeft + ' דקות.',
      });
    }

    const body = JSON.parse((e && e.postData && e.postData.contents) || '{}');
    const providedPin = String(body.pin || '').trim();

    // Server-side PIN validation with rate-limiting lockout
    if (providedPin !== cfg.pin) {
      const fails = Number(cache.get(FAIL_COUNT_KEY) || '0') + 1;
      if (fails >= MAX_FAILED_ATTEMPTS) {
        const until = Date.now() + LOCKOUT_SECONDS * 1000;
        cache.put(LOCKOUT_KEY, String(until), LOCKOUT_SECONDS);
        cache.remove(FAIL_COUNT_KEY);
        return jsonResponse_({
          ok: false,
          error: '5 ניסיונות שגויים — הגישה נחסמה אוטומטית ל-15 דקות.',
        });
      }
      cache.put(FAIL_COUNT_KEY, String(fails), LOCKOUT_SECONDS);
      return jsonResponse_({
        ok: false,
        error: 'קוד הגישה שגוי (נותרו ' + (MAX_FAILED_ATTEMPTS - fails) + ' ניסיונות).',
      });
    }

    // Valid PIN — reset failed counter
    cache.remove(FAIL_COUNT_KEY);
    cache.remove(LOCKOUT_KEY);

    if (body.action === 'upload') {
      return jsonResponse_(handleDirectUpload_(cfg, body));
    }

    if (body.action === 'import_link') {
      return jsonResponse_(handleLinkImport_(cfg, body));
    }

    if (body.action === 'sync_drive') {
      return jsonResponse_(syncDriveToGitHubInternal_(cfg));
    }

    return jsonResponse_({ ok: false, error: 'פעולה לא מוכרת.' });
  } catch (err) {
    return jsonResponse_({ ok: false, error: 'שגיאה בשרת הגשר: ' + err.message });
  }
}

function sanitizeFileName_(name, fallbackExt) {
  const clean = String(name || 'material')
    .replace(/[\u200e\u200f\u202a-\u202e\u2066-\u2069]/g, '')
    .replace(/[\\/:*?"<>|#%?]/g, '_')
    .replace(/\s+/g, ' ')
    .trim();
  if (clean.indexOf('.') === -1 && fallbackExt) {
    return clean + fallbackExt;
  }
  return clean;
}

function parseGoogleDriveUrl_(rawUrl) {
  const url = String(rawUrl || '').trim();
  const folderMatch = url.match(/drive\.google\.com\/drive(?:\/u\/\d+)?\/folders\/([a-zA-Z0-9_-]{10,})/);
  if (folderMatch) {
    return { kind: 'folder', id: folderMatch[1] };
  }
  const dMatch = url.match(/(?:docs|drive)\.google\.com\/(?:document|presentation|spreadsheets|file)\/(?:u\/\d+\/)?d\/([a-zA-Z0-9_-]{10,})/);
  if (dMatch) {
    return { kind: 'file', id: dMatch[1] };
  }
  const idParamMatch = url.match(/(?:docs|drive)\.google\.com\/[^\s]*[?&]id=([a-zA-Z0-9_-]{10,})/);
  if (idParamMatch) {
    return { kind: 'file', id: idParamMatch[1] };
  }
  return null;
}

function exportDriveFilePayload_(file) {
  const mime = file.getMimeType();
  const rawName = file.getName();

  if (
    mime === 'application/vnd.google-apps.document' ||
    mime === 'application/vnd.google-apps.presentation' ||
    mime === 'application/vnd.google-apps.spreadsheet'
  ) {
    try {
      const pdfBlob = file.getAs(MimeType.PDF);
      const bytes = pdfBlob.getBytes();
      const baseName = rawName.replace(/\.(pdf|txt|docx?)$/i, '');
      return {
        bytes: bytes,
        mimeType: 'application/pdf',
        fileName: sanitizeFileName_(baseName + '.pdf', '.pdf'),
      };
    } catch (e) {
      if (mime === 'application/vnd.google-apps.document') {
        const text = DocumentApp.openById(file.getId()).getBody().getText();
        return {
          bytes: Utilities.newBlob(text, 'text/plain').getBytes(),
          mimeType: 'text/plain',
          fileName: sanitizeFileName_(rawName + '.txt', '.txt'),
        };
      }
      throw e;
    }
  }

  if (!SUPPORTED_MIMES[mime]) {
    throw new Error('סוג הקובץ (' + mime + ') אינו נתמך עדיין. נתמכים: Google Docs/Slides/Sheets, PDF, Word, תמונות וטקסט.');
  }

  const blob = file.getBlob();
  return {
    bytes: blob.getBytes(),
    mimeType: mime,
    fileName: sanitizeFileName_(rawName, SUPPORTED_MIMES[mime]),
  };
}

function handleLinkImport_(cfg, body) {
  const url = String(body.url || '').trim();
  const parsed = parseGoogleDriveUrl_(url);
  if (!parsed) {
    return {
      ok: false,
      error: 'הקישור לא זוהה כקישור תקין של Google Drive / Docs / Slides. הדביקי את הקישור המלא.',
    };
  }

  const destFolder = DriveApp.getFolderById(cfg.folderId);
  const syncedMap = JSON.parse(cfg.props.getProperty('SYNCED_DRIVE_MAP') || '{}');
  const uploaded = [];

  try {
    if (parsed.kind === 'folder') {
      const srcFolder = DriveApp.getFolderById(parsed.id);
      const files = srcFolder.getFiles();
      let count = 0;
      while (files.hasNext() && count < 10) {
        const file = files.next();
        const mime = file.getMimeType();
        if (!SUPPORTED_MIMES[mime]) continue;
        const payload = exportDriveFilePayload_(file);
        if (payload.bytes.length > MAX_UPLOAD_BYTES) continue;

        const backupBlob = Utilities.newBlob(payload.bytes, payload.mimeType, payload.fileName);
        const backupFile = destFolder.createFile(backupBlob);
        syncedMap[backupFile.getId()] = backupFile.getLastUpdated().getTime();

        pushBytesToGitHub_(
          cfg.githubToken,
          payload.fileName,
          payload.bytes,
          'Import from Drive link: ' + payload.fileName,
        );
        uploaded.push(payload.fileName);
        count++;
      }

      if (uploaded.length === 0) {
        return {
          ok: false,
          error: 'לא נמצאו בתיקייה המשותפת קבצים נתמכים (עד 14MB) לייבוא.',
        };
      }
    } else {
      const file = DriveApp.getFileById(parsed.id);
      const payload = exportDriveFilePayload_(file);
      if (payload.bytes.length > MAX_UPLOAD_BYTES) {
        return { ok: false, error: 'הקובץ בקישור חורג ממגבלת הגודל המותרת (14MB).' };
      }

      // Save a backup copy into the private Drive folder so it stays safe even if original share changes
      const backupBlob = Utilities.newBlob(payload.bytes, payload.mimeType, payload.fileName);
      const backupFile = destFolder.createFile(backupBlob);
      syncedMap[backupFile.getId()] = backupFile.getLastUpdated().getTime();

      pushBytesToGitHub_(
        cfg.githubToken,
        payload.fileName,
        payload.bytes,
        'Import from Drive link: ' + payload.fileName,
      );
      uploaded.push(payload.fileName);
    }
  } catch (err) {
    const msg = String(err && err.message ? err.message : err);
    if (
      msg.indexOf('Access denied') !== -1 ||
      msg.indexOf('No item with the given ID') !== -1 ||
      msg.indexOf('permission') !== -1
    ) {
      return {
        ok: false,
        error: 'אין גישה לקישור הזה. ודאי שהקובץ פתוח לצפייה ("כל מי שיש לו את הקישור") או משותף עם חשבון ה-Drive של האתר.',
      };
    }
    return { ok: false, error: 'שגיאה בייבוא הקישור: ' + msg };
  }

  cfg.props.setProperty('SYNCED_DRIVE_MAP', JSON.stringify(syncedMap));

  return {
    ok: true,
    triggered: true,
    uploaded: uploaded,
    message:
      uploaded.length === 1
        ? 'הקובץ מהקישור נשמר ב-Drive ונשלח לעיבוד חכם ב-Gemini!'
        : 'נשלחו ' + uploaded.length + ' קבצים מהקישור לעיבוד חכם ב-Gemini!',
  };
}

function handleDirectUpload_(cfg, body) {
  const rawName = body.fileName || 'study-file';
  const mimeType = body.mimeType || 'application/octet-stream';
  const base64Data = String(body.base64Data || '');

  if (!base64Data) {
    return { ok: false, error: 'לא התקבל תוכן קובץ.' };
  }

  // Server-side size guard before base64 decode
  if (base64Data.length > Math.ceil(MAX_UPLOAD_BYTES * 1.4)) {
    return { ok: false, error: 'הקובץ חורג ממגבלת הגודל המותרת (14MB).' };
  }

  const bytes = Utilities.base64Decode(base64Data);
  if (bytes.length > MAX_UPLOAD_BYTES) {
    return { ok: false, error: 'הקובץ חורג ממגבלת הגודל המותרת (14MB).' };
  }

  const fallbackExt = SUPPORTED_MIMES[mimeType] || '';
  const safeName = sanitizeFileName_(rawName, fallbackExt);
  const blob = Utilities.newBlob(bytes, mimeType, safeName);

  // 1. Save a backup copy into the private Google Drive folder
  const folder = DriveApp.getFolderById(cfg.folderId);
  const driveFile = folder.createFile(blob);

  // 2. Push straight to GitHub materials/ (automatically triggers Gemini + deploy!)
  const pushedPath = pushBytesToGitHub_(
    cfg.githubToken,
    safeName,
    bytes,
    'Add study file from app: ' + safeName,
  );

  // 3. Mark this Drive file as already synced so sync_drive won't re-upload it
  const syncedMap = JSON.parse(cfg.props.getProperty('SYNCED_DRIVE_MAP') || '{}');
  syncedMap[driveFile.getId()] = driveFile.getLastUpdated().getTime();
  cfg.props.setProperty('SYNCED_DRIVE_MAP', JSON.stringify(syncedMap));

  return {
    ok: true,
    triggered: true,
    uploaded: [safeName],
    path: pushedPath,
    message: 'הקובץ נשמר ב-Drive ונשלח לעיבוד חכם ב-Gemini!',
  };
}

/**
 * Can be called either via Web App button OR via an optional 10-min Google time trigger.
 */
function syncDriveToGitHub() {
  const cfg = getConfig_();
  const res = syncDriveToGitHubInternal_(cfg);
  Logger.log(JSON.stringify(res));
  return res;
}

function syncDriveToGitHubInternal_(cfg) {
  const syncedMap = JSON.parse(cfg.props.getProperty('SYNCED_DRIVE_MAP') || '{}');
  const folder = DriveApp.getFolderById(cfg.folderId);
  const files = folder.getFiles();
  const uploaded = [];

  while (files.hasNext()) {
    const file = files.next();
    const mime = file.getMimeType();
    if (!SUPPORTED_MIMES[mime]) continue;
    if (file.getSize() > MAX_UPLOAD_BYTES) continue;

    const id = file.getId();
    const updatedMs = file.getLastUpdated().getTime();
    if (syncedMap[id] === updatedMs) continue;

    const payload = exportDriveFilePayload_(file);
    if (payload.bytes.length > MAX_UPLOAD_BYTES) continue;

    pushBytesToGitHub_(
      cfg.githubToken,
      payload.fileName,
      payload.bytes,
      'Sync from Drive: ' + payload.fileName,
    );
    syncedMap[id] = updatedMs;
    uploaded.push(payload.fileName);
  }

  // Also check live class glossary Google Doc if configured in Script Properties
  if (cfg.liveGdocId) {
    try {
      const docFile = DriveApp.getFileById(cfg.liveGdocId);
      const docUpdatedMs = docFile.getLastUpdated().getTime();
      const key = 'live_gdoc_' + cfg.liveGdocId;
      if (syncedMap[key] !== docUpdatedMs) {
        const text = DocumentApp.openById(cfg.liveGdocId).getBody().getText();
        const bytes = Utilities.newBlob(text, 'text/plain').getBytes();
        const name = 'glossary-live-doc.txt';
        pushBytesToGitHub_(cfg.githubToken, name, bytes, 'Sync updated class glossary Google Doc');
        syncedMap[key] = docUpdatedMs;
        uploaded.push('מושגים מתעדכנים (Google Doc)');
      }
    } catch (e) {
      // Ignore if doc isn't accessible in this account
    }
  }

  cfg.props.setProperty('SYNCED_DRIVE_MAP', JSON.stringify(syncedMap));

  if (uploaded.length === 0) {
    return {
      ok: true,
      triggered: false,
      uploaded: [],
      message: 'לא נמצאו קבצים חדשים או מעודכנים ב-Drive — האתר כבר מעודכן!',
    };
  }

  return {
    ok: true,
    triggered: true,
    uploaded: uploaded,
    message: 'נשלחו ' + uploaded.length + ' קבצים חדשים לעיבוד ב-Gemini!',
  };
}

function pushBytesToGitHub_(token, fileName, bytes, commitMessage) {
  const repoPath = 'materials/' + fileName;
  const encodedPath = repoPath
    .split('/')
    .map(function (seg) {
      return encodeURIComponent(seg);
    })
    .join('/');
  const apiUrl =
    'https://api.github.com/repos/' + GITHUB_OWNER + '/' + GITHUB_REPO + '/contents/' + encodedPath;

  const headers = {
    Authorization: 'Bearer ' + token,
    Accept: 'application/vnd.github+json',
    'X-GitHub-Api-Version': '2022-11-28',
  };

  let existingSha = null;
  const getResp = UrlFetchApp.fetch(apiUrl + '?ref=' + GITHUB_BRANCH, {
    method: 'get',
    headers: headers,
    muteHttpExceptions: true,
  });
  if (getResp.getResponseCode() === 200) {
    existingSha = JSON.parse(getResp.getContentText()).sha;
  }

  const payload = {
    message: commitMessage,
    content: Utilities.base64Encode(bytes),
    branch: GITHUB_BRANCH,
  };
  if (existingSha) {
    payload.sha = existingSha;
  }

  const putResp = UrlFetchApp.fetch(apiUrl, {
    method: 'put',
    contentType: 'application/json',
    headers: headers,
    payload: JSON.stringify(payload),
    muteHttpExceptions: true,
  });

  const code = putResp.getResponseCode();
  if (code !== 200 && code !== 201) {
    throw new Error('GitHub API error (' + code + '): ' + putResp.getContentText());
  }

  return repoPath;
}
