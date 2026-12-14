# מדריך הפעלה והעלאה לאוויר — אתר הלמידה של מעיין (מד"א קורס 60)

הפרויקט כבר כולל את כל 18 החומרים הנוכחיים מעובדים ומסודרים ב-`public/data/study-data.json`, ואת תשתית הסנכרון האוטומטית עם **Google Drive + Gemini + GitHub Pages**.

---

## שלב 1: העלאה ל-GitHub והפעלת GitHub Pages (2 דקות)
1. צור ריפו חדש ב-GitHub (למשל `mda-maayan-60`).
2. דחוף את תיקיית `mda-study-app` אל ענף `main`.
3. ב-GitHub היכנס ל-**Settings → Pages**:
   - תחת **Build and deployment → Source** בחר **GitHub Actions**.
4. תוך דקה האתר יהיה באוויר בכתובת:
   `https://<USERNAME>.github.io/mda-maayan-60/`
5. **באייפד ובאייפון של מעיין:** פתח את הקישור ב-Safari → כפתור שיתוף → **"הוסף למסך הבית"** (Add to Home Screen). האתר יופיע כאפליקציה עם סמל מד"א!

---

## שלב 2: חיבור העדכון האוטומטי מ-Google Drive ו-Gemini
היכנס ב-GitHub ל-**Settings → Secrets and variables → Actions** והוסף 3 Secrets:

| שם ה-Secret | מה להכניס בו |
|---|---|
| `GEMINI_API_KEY` | מפתח ה-API מ-Google AI Studio (`https://aistudio.google.com/apikey`) |
| `GOOGLE_DRIVE_FOLDER_ID` | מזהה התיקייה ב-Google Drive (החלק האחרון בכתובת התיקייה אחרי `/folders/...`) |
| `GOOGLE_SERVICE_ACCOUNT_JSON` | תוכן קובץ ה-JSON של Service Account מ-Google Cloud (לשתף איתו את תיקיית ה-Drive בהרשאת **Viewer**!) |

### איך מוסיפים חומרים חדשים בעתיד?
שתי דרכים (שתיהן עובדות אוטומטית!):
1. **זורקים קובץ לתיקיית ה-Google Drive** (PDF, DOCX, תמונת וואטסאפ של הלוח, או מעדכנים את ה-Google Doc של המושגים) — GitHub Actions סורק כל 30 דקות (או בלחיצה ידנית על **Actions → Run workflow**), מעבד רק קבצים חדשים/שהשתנו בעזרת Gemini, ומעדכן את האתר אוטומטית.
2. **או זורקים קובץ לתיקיית `materials/` בריפו** ודוחפים — האתר מתעדכן תוך דקה.

---

## הרצה מקומית במחשב (לבדיקה)
```powershell
npm install
npm run dev
```
לסנכרון ידני מקומי מול קבצים חדשים בתיקיית `materials/`:
```powershell
$env:GEMINI_API_KEY="YOUR_KEY"
npm run sync:materials
```
