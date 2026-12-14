/**
 * Google Apps Script Bridge — MDA Course 60 (Maayan)
 * --------------------------------------------------
 * Paste this file into https://script.google.com (under 18noam.photos@gmail.com)
 *
 * Security:
 *   NONE of your secrets (PIN, GitHub Token) live in the public website or GitHub repo.
 *   Set these 3 Script Properties inside Project Settings -> Script Properties:
 *     1. SYNC_PIN        = <4-digit secret PIN>
 *     2. GITHUB_TOKEN    = <Fine-Grained PAT for 18noamphotos-blip/mda-maayan-60 (Contents: Read & Write)>
 *     3. DRIVE_FOLDER_ID = <Private Google Drive Folder ID>
 *   Optional:
 *     4. LIVE_GDOC_ID    = 12Kw5f83AZXCZdy9QYPc2EKnzkJpjOcJG0tL0xB640WE
 */

const GITHUB_OWNER = '18noamphotos-blip';
const GITHUB_REPO = 'mda-maayan-60';
const GITHUB_BRANCH = 'main';

const SUPPORTED_MIMES = {
  'application/pdf': '.pdf',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document': '.docx',
  'text/plain': '.txt',
  'text/markdown': '.md',
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
  'application/vnd.google-apps.document': '.txt',
};

function getConfig_() {
  const props = PropertiesService.getScriptProperties();
  return {
    pin: (props.getProperty('SYNC_PIN') || '').trim(),
    githubToken: (props.getProperty('GITHUB_TOKEN') || '').trim(),
    folderId: (props.getProperty('DRIVE_FOLDER_ID') || '1HiIxz3u2GAUEvHLaCOSipTM747vFMIJ2').trim(),
    liveGdocId: (props.getProperty('LIVE_GDOC_ID') || '12Kw5f83AZXCZdy9QYPc2EKnzkJpjOcJG0tL0xB640WE').trim(),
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
    if (!cfg.pin || !cfg.githubToken) {
      return jsonResponse_({
        ok: false,
        error: 'הגשר עדיין לא הוגדר במלואו (חסרים SYNC_PIN או GITHUB_TOKEN ב-Script Properties).',
      });
    }

    const body = JSON.parse((e && e.postData && e.postData.contents) || '{}');
    const providedPin = String(body.pin || '').trim();

    // Server-side PIN validation — never stored in website HTML/JS!
    if (providedPin !== cfg.pin) {
      return jsonResponse_({ ok: false, error: 'קוד הגישה שגוי.' });
    }

    if (body.action === 'upload') {
      return jsonResponse_(handleDirectUpload_(cfg, body));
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
    .replace(/[\\/:*?"<>|#%?]/g, '_')
    .replace(/\s+/g, ' ')
    .trim();
  if (clean.indexOf('.') === -1 && fallbackExt) {
    return clean + fallbackExt;
  }
  return clean;
}

function handleDirectUpload_(cfg, body) {
  const rawName = body.fileName || 'study-file';
  const mimeType = body.mimeType || 'application/octet-stream';
  const base64Data = body.base64Data || '';

  if (!base64Data) {
    return { ok: false, error: 'לא התקבל תוכן קובץ.' };
  }

  const fallbackExt = SUPPORTED_MIMES[mimeType] || '';
  const safeName = sanitizeFileName_(rawName, fallbackExt);
  const bytes = Utilities.base64Decode(base64Data);
  const blob = Utilities.newBlob(bytes, mimeType, safeName);

  // 1. Save a backup copy into the private Google Drive folder
  const folder = DriveApp.getFolderById(cfg.folderId);
  const driveFile = folder.createFile(blob);

  // 2. Push straight to GitHub materials/ (automatically triggers Gemini + deploy!)
  const pushedPath = pushBytesToGitHub_(cfg.githubToken, safeName, bytes, 'Add study file from app: ' + safeName);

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
 * Can be called either via Web App button OR via an optional 10-min Google time trigger!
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

    const id = file.getId();
    const updatedMs = file.getLastUpdated().getTime();
    if (syncedMap[id] === updatedMs) continue;

    let bytes;
    let fileName = file.getName();

    if (mime === 'application/vnd.google-apps.document') {
      const text = DocumentApp.openById(id).getBody().getText();
      bytes = Utilities.newBlob(text, 'text/plain').getBytes();
      fileName = sanitizeFileName_(fileName + '.txt', '.txt');
    } else {
      bytes = file.getBlob().getBytes();
      fileName = sanitizeFileName_(fileName, SUPPORTED_MIMES[mime]);
    }

    pushBytesToGitHub_(cfg.githubToken, fileName, bytes, 'Sync from Drive: ' + fileName);
    syncedMap[id] = updatedMs;
    uploaded.push(fileName);
  }

  // Also check live class glossary Google Doc if accessible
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

  // Check if file already exists to include its sha for clean overwrite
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
