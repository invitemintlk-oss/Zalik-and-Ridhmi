# Google Sheets setup (RSVP + Wishes)

Spreadsheet: https://docs.google.com/spreadsheets/d/1NhCNLztRNjAKHi26MLN39NJ1RvOv9yyecy56qsBqq6k/edit

1. Open the spreadsheet → **Extensions ▸ Apps Script**.
2. Delete everything in `Code.gs` and paste the full contents of `code.ts` (same as `google-apps-script/code.gs`).
3. Save. (Optional) select `setup` in the toolbar and click **Run** once — approve permissions — to create the
   **RSVP** and **Wishes** sheets with gold headers right away. Otherwise they are created on the first submission.
4. **Deploy ▸ New deployment** → type **Web app** → Execute as **Me** → Who has access **Anyone** → **Deploy**.
5. Copy the Web App URL (ends in `/exec`) and either:
   - paste it into `SCRIPT_URL_FALLBACK` in `src/config.ts`, **or**
   - create `.env` in the project root with `VITE_GOOGLE_APPS_SCRIPT_URL=YOUR_WEB_APP_URL`
     (on Vercel: Project ▸ Settings ▸ Environment Variables, then redeploy).
6. Restart `npm run dev` / redeploy.

Sheets created automatically:

| Sheet  | Columns |
| ------ | ------- |
| RSVP   | Timestamp · Full Name · Phone · Attendance · Guests · Notes · Invited As |
| Wishes | Timestamp · Name · Message |

Test the deployment: open `YOUR_WEB_APP_URL?action=wishes` in a browser — it should return `{"ok":true,"wishes":[...]}`.

If you change the script later: **Deploy ▸ Manage deployments ▸ Edit ▸ Version: New version** (keeps the same URL).
