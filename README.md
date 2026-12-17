# StudyTrack AI — SPCK Web App

A responsive HTML/CSS/JavaScript edition of StudyTrack AI for SPCK Editor. It includes the same RGPV B.Tech Semester-I syllabus dataset: 5 subjects and 430 topic records.

## Open in SPCK Editor
1. Extract `StudyTrackAI_SPCK_Web.zip`.
2. In SPCK Editor, open the extracted `StudyTrackAI_SPCK_Web` folder.
3. Open `index.html` and tap Preview / Run.
4. Keep `assets/topics.json`, `app.js`, `style.css`, and `manifest.json` in their original relative paths.

## Features
- Modern responsive dashboard and mobile bottom navigation.
- Five subjects and all 430 syllabus/practical topic records.
- Search/filter topics and set Pending, In Progress, or Completed.
- Date-wise timetable from 17 Dec 2026 to 20 Jan 2027, weekend sessions, add/remove sessions, mark complete, carry forward.
- Revision and PYQ activity log.
- Subject-wise analytics and overall progress.
- JSON backup/restore, CSV export, progress poster PNG.
- Local persistence using browser localStorage; works without a backend after the first project files are loaded.

## Notes / browser limitations
- This is a browser-based web app, not a native Android APK. In SPCK, use its preview/local server rather than opening the HTML as a raw file if fetch restrictions occur.
- The Android app's 11:30 PM exact alarm and reboot receiver cannot be replicated reliably by a normal web page. The web edition stores a reminder preference only; browser notifications/reminders are not guaranteed while the page is closed.
- Local progress is stored in the browser on the current device. Use Backup to move data to another device/browser.
- The timetable auto-seeds the same date window and study blocks. Because the window has finite capacity, remaining topics can be added manually.
- No remote AI model, login, cloud sync, or external API is included; “AI” is the app name.
