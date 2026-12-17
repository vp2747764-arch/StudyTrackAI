
/* ==========================================
   STUDYTRACK AI - COMPLETE WEB APP
   RGPV B.Tech Semester I
   GitHub Pages Compatible
========================================== */

const $ = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];

const SUBJECTS = [
 {code:'BT102',name:'Mathematics-I',color:'#8268e8',short:'MATH'},
 {code:'BT205',name:'Basic Computer Engineering',color:'#3da98d',short:'BCE'},
 {code:'BT201',name:'Engineering Physics',color:'#e5a14c',short:'PHY'},
 {code:'BT203',name:'Basic Mechanical Engineering',color:'#5599dc',short:'MECH'},
 {code:'BT204',name:'Basic Civil Engineering & Mechanics',color:'#d879a7',short:'CIVIL'}
];

const START = '2026-12-17';
const END = '2027-01-20';
const STORAGE_KEY = 'studytrack_web_v1';

let topics = [];
let schedule = [];
let history = [];
let notes = {};

let selectedSubject = 'all';
let selectedDate = START;
let visibleCount = 80;
let editingId = null;

/* ==========================================
   DATE HELPERS
========================================== */

const todayISO = () => {
 const d = new Date();
 return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
};

const fmtDate = d =>
 new Date(d+'T12:00:00').toLocaleDateString('en-IN',{
  weekday:'long',
  day:'numeric',
  month:'long',
  year:'numeric'
 });

const shortDate = d =>
 new Date(d+'T12:00:00').toLocaleDateString('en-IN',{
  day:'numeric',
  month:'short'
 });

const uid = () =>
 Date.now().toString(36)+Math.random().toString(36).slice(2,7);

function escapeHtml(s) {
 return String(s ?? '').replace(/[&<>"']/g,c=>({
  '&':'&amp;',
  '<':'&lt;',
  '>':'&gt;',
  '"':'&quot;',
  "'":'&#39;'
 }[c]));
}

/* ==========================================
   NOTIFICATIONS
========================================== */

function toast(msg) {
 const t = $('#toast');
 if (!t) return;

 t.textContent = msg;
 t.classList.add('show');

 clearTimeout(toast.timer);

 toast.timer = setTimeout(()=>{
  t.classList.remove('show');
 },2400);
}

/* ==========================================
   STORAGE AND BACKUP
========================================== */

function save() {
 try {
  localStorage.setItem(STORAGE_KEY,JSON.stringify({
   topics,
   schedule,
   history,
   notes,
   settings:{
    reminder:$('#reminderTime')?.value || '23:30',
    enabled:$('#reminderEnabled')?.checked || false
   }
  }));
 } catch(e) {
  console.error('Storage error:',e);
  toast('Could not save data. Check browser storage.');
 }
}

function load() {
 try {
  const data = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null');

  if (!data) return;

  // Preserve topic progress using stable topic IDs.
  const savedTopics = Array.isArray(data.topics) ? data.topics : [];

  const savedMap = new Map(
   savedTopics.map(t=>[String(t.id),t])
  );

  topics = topics.map(t=>{
   const old = savedMap.get(String(t.id));

   return {
    ...t,
    status:old?.status || 'PENDING'
   };
  });

  schedule = Array.isArray(data.schedule) ? data.schedule : [];
  history = Array.isArray(data.history) ? data.history : [];
  notes = data.notes && typeof data.notes === 'object' ? data.notes : {};

  if (data.settings) {
   $('#reminderTime').value = data.settings.reminder || '23:30';
   $('#reminderEnabled').checked = !!data.settings.enabled;
  }

 } catch(e) {
  console.error('Loading saved data failed:',e);
 }
}

function statusText(s) {
 return s==='COMPLETED' ? 'Completed' :
        s==='IN_PROGRESS' ? 'In progress' : 'Pending';
}

function getTopic(id) {
 return topics.find(t=>String(t.id)===String(id));
}

/* ==========================================
   STATISTICS
========================================== */

function stats() {
 const done = topics.filter(t=>t.status==='COMPLETED').length;
 const progress = topics.filter(t=>t.status==='IN_PROGRESS').length;

 return {
  done,
  progress,
  pending:topics.length-done-progress,
  pct:topics.length ? Math.round(done/topics.length*100) : 0
 };
}

function subjectStats(code) {
 const arr = topics.filter(t=>t.code===code);
 const done = arr.filter(t=>t.status==='COMPLETED').length;

 return {
  total:arr.length,
  done,
  pct:arr.length ? Math.round(done/arr.length*100) : 0
 };
}

/* ==========================================
   DASHBOARD
========================================== */

function renderDashboard() {
 const s = stats();

 $('#totalTopics').textContent = topics.length;
 $('#completedTopics').textContent = s.done;
 $('#inProgressTopics').textContent = s.progress;

 $('#overallPercent').innerHTML = s.pct+'<small>%</small>';
 $('#overallBar').style.width = s.pct+'%';

 $('#completionHint').textContent =
  s.done ? `${s.pending} topics still to go` :
  'Your journey starts here';

 $('#todayLabel').textContent =
  new Date().toLocaleDateString('en-IN',{
   day:'numeric',
   month:'short'
  });

 $('#todayPlanDate').textContent = fmtDate(todayISO());

 $('#subjectProgressList').innerHTML = SUBJECTS.map(sub=>{
  const x = subjectStats(sub.code);

  return `
   <div class="subject-progress-row">
    <div>
     <div class="subject-meta">
      <b>${escapeHtml(sub.name)}</b>
      <span>${x.done}/${x.total}</span>
     </div>
     <div class="bar-track">
      <span style="width:${x.pct}%;background:${sub.color}"></span>
     </div>
    </div>
    <span style="font-size:9px;color:#929bad">${x.pct}%</span>
   </div>
  `;
 }).join('');

 const list = schedule
  .filter(x=>x.date===todayISO())
  .sort((a,b)=>a.start.localeCompare(b.start))
  .slice(0,5);

 $('#todayPlanList').innerHTML = list.length
  ? list.map(x=>{
     const t = getTopic(x.topicId);

     return `
      <div class="today-item">
       <div class="today-time">${escapeHtml(x.start)}</div>
       <div>
        <div class="today-name">${escapeHtml(t?.title || 'Study session')}</div>
        <div class="today-sub">${escapeHtml(t?.subject || 'Custom session')}</div>
       </div>
       <span class="status-pill ${t?.status==='COMPLETED'?'done':''}">
        ${t?.status==='COMPLETED'?'DONE':'PLAN'}
       </span>
      </div>
     `;
    }).join('')
  : '<div class="empty-state">No sessions planned for today.<br>Add a session from your timetable.</div>';
}

/* ==========================================
   SUBJECTS AND TOPICS
========================================== */

function renderSubjectCards() {
 const html = SUBJECTS.map(s=>{
  const x = subjectStats(s.code);

  return `
   <button class="subject-card ${selectedSubject===s.code?'selected':''}" data-subject="${s.code}">
    <span class="subject-code">${s.code}</span>
    <b>${escapeHtml(s.name)}</b>
    <small>${x.done} of ${x.total} completed · ${x.pct}%</small>
    <div class="bar-track">
     <span style="width:${x.pct}%;background:${s.color}"></span>
    </div>
   </button>
  `;
 }).join('');

 $('#subjectCards').innerHTML = html;

 $$('[data-subject]').forEach(b=>{
  b.onclick = ()=>{
   selectedSubject =
    selectedSubject===b.dataset.subject ? 'all' : b.dataset.subject;

   visibleCount = 80;
   renderSubjects();
  };
 });
}

function renderSubjects() {
 renderSubjectCards();

 const q = $('#topicSearch').value.toLowerCase();
 const status = $('#statusFilter').value;

 const filtered = topics.filter(t=>
  (selectedSubject==='all' || t.code===selectedSubject) &&
  (status==='all' || t.status===status) &&
  (!q || `${t.title} ${t.subject} ${t.unit} ${t.code}`.toLowerCase().includes(q))
 );

 $('#topicHeading').textContent =
  selectedSubject==='all'
   ? 'All syllabus topics'
   : SUBJECTS.find(x=>x.code===selectedSubject)?.name+' topics';

 $('#topicSubheading').textContent =
  'Update your learning status as you go';

 $('#topicCount').textContent = filtered.length+' topics';

 const shown = filtered.slice(0,visibleCount);

 $('#topicList').innerHTML = shown.length
  ? shown.map(t=>`
   <div class="topic-row">
    <button class="topic-check ${t.status==='COMPLETED'?'checked':''}"
     data-complete="${escapeHtml(t.id)}"
     title="Mark completed">
     ${t.status==='COMPLETED'?'✓':''}
    </button>

    <div>
     <div class="topic-title">${escapeHtml(t.title)}</div>
     <div class="topic-detail">
      ${escapeHtml(t.code)} · ${escapeHtml(t.unit)}
      · <button class="note-link" data-note="${escapeHtml(t.id)}">
       ${notes[t.id]?'Edit note':'Add note'}
      </button>
     </div>
    </div>

    <select data-status="${escapeHtml(t.id)}">
     <option value="PENDING" ${t.status==='PENDING'?'selected':''}>Pending</option>
     <option value="IN_PROGRESS" ${t.status==='IN_PROGRESS'?'selected':''}>In progress</option>
     <option value="COMPLETED" ${t.status==='COMPLETED'?'selected':''}>Completed</option>
    </select>
   </div>
  `).join('')
  : '<div class="empty-state">No topics match your filters.</div>';

 $('#topicFooter').textContent =
  filtered.length>shown.length
   ? `Showing ${shown.length} of ${filtered.length} topics · `
   : '';

 if (filtered.length>shown.length) {
  const b = document.createElement('button');
  b.className = 'text-btn';
  b.textContent = 'Load more topics';

  b.onclick = ()=>{
   visibleCount += 80;
   renderSubjects();
  };

  $('#topicFooter').append(b);
 }

 $$('[data-status]').forEach(el=>{
  el.onchange = ()=>updateStatus(el.dataset.status,el.value);
 });

 $$('[data-complete]').forEach(el=>{
  el.onclick = ()=>{
   const t = getTopic(el.dataset.complete);
   if (!t) return;

   updateStatus(
    t.id,
    t.status==='COMPLETED'?'PENDING':'COMPLETED'
   );
  };
 });

 $$('[data-note]').forEach(el=>{
  el.onclick = ()=>{
   const id = el.dataset.note;

   const value = prompt(
    'Personal note for this topic:',
    notes[id] || ''
   );

   if (value!==null) {
    notes[id] = value.trim();
    save();
    renderSubjects();
    toast('Topic note saved');
   }
  };
 });
}

function updateStatus(id,status) {
 const t = getTopic(id);
 if (!t) return;

 t.status = status;

 save();
 renderAll();

 toast('Topic status updated');
}

/* ==========================================
   TIMETABLE
========================================== */

function duration(a,b) {
 const [h,m] = a.split(':').map(Number);
 const [x,y] = b.split(':').map(Number);

 return ((x*60+y)-(h*60+m)+1440)%1440;
}

function renderTimetable() {
 const date = selectedDate;

 $('#selectedDateText').textContent = fmtDate(date);
 $('#datePicker').value = date;

 const arr = schedule
  .filter(x=>x.date===date)
  .sort((a,b)=>a.start.localeCompare(b.start));

 const done = arr.filter(x=>
  getTopic(x.topicId)?.status==='COMPLETED'
 ).length;

 $('#scheduleSummary').innerHTML = `
  <div class="summary-chip">
   <small>PLANNED SESSIONS</small>
   <b>${arr.length}</b>
  </div>
  <div class="summary-chip">
   <small>COMPLETED</small>
   <b>${done}</b>
  </div>
  <div class="summary-chip">
   <small>TIME BLOCKED</small>
   <b>${arr.reduce((n,x)=>n+duration(x.start,x.end),0)} <small>min</small></b>
  </div>
 `;

 $('#scheduleList').innerHTML = arr.length
  ? arr.map(x=>{
     const t = getTopic(x.topicId);
     const isDone = t?.status==='COMPLETED';

     return `
      <div class="schedule-row ${isDone?'done':''}">
       <div class="schedule-time">
        ${escapeHtml(x.start)} – ${escapeHtml(x.end)}
       </div>

       <div class="timeline-dot"></div>

       <div class="schedule-info">
        <b>${escapeHtml(t?.title || 'Topic unavailable')}</b>
        <small>${escapeHtml(t?.subject || '')} · ${escapeHtml(x.kind || 'STUDY').replace('_',' ')}</small>
       </div>

       <div class="schedule-actions">
        <button class="tiny-btn" data-toggle="${escapeHtml(x.id)}">
         ${isDone?'↶ Undo':'✓ Complete'}
        </button>
        <button class="tiny-btn" data-carry="${escapeHtml(x.id)}">
         Carry forward
        </button>
        <button class="tiny-btn danger" data-remove="${escapeHtml(x.id)}">×</button>
       </div>
      </div>
     `;
    }).join('')
  : '<div class="empty-state">A fresh page for a fresh start.<br>No sessions on this date. Add a topic to plan your day.</div>';

 $$('[data-toggle]').forEach(b=>{
  b.onclick = ()=>{
   const x = schedule.find(z=>z.id===b.dataset.toggle);
   const t = x && getTopic(x.topicId);
   if (!t) return;

   updateStatus(
    t.id,
    t.status==='COMPLETED'?'PENDING':'COMPLETED'
   );
  };
 });

 $$('[data-remove]').forEach(b=>{
  b.onclick = ()=>{
   schedule = schedule.filter(x=>x.id!==b.dataset.remove);
   save();
   renderTimetable();
   renderDashboard();
   toast('Session removed');
  };
 });

 $$('[data-carry]').forEach(b=>{
  b.onclick = ()=>carryForward(b.dataset.carry);
 });
}

function carryForward(id) {
 const x = schedule.find(z=>z.id===id);
 if (!x) return;

 const target = new Date(x.date+'T12:00:00');
 target.setDate(target.getDate()+1);

 let placed = false;

 for (let i=0;i<14;i++) {
  const d = `${target.getFullYear()}-${String(target.getMonth()+1).padStart(2,'0')}-${String(target.getDate()).padStart(2,'0')}`;

  if (d>END) break;

  const used = schedule
   .filter(z=>z.date===d)
   .map(z=>z.start);

  const slot = ['15:10','15:55','19:50','20:35']
   .find(t=>!used.includes(t));

  if (slot) {
   schedule = schedule.filter(z=>z.id!==id);

   const [h,m] = slot.split(':').map(Number);
   const total = h*60+m+45;

   const end =
    `${String(Math.floor(total/60)%24).padStart(2,'0')}:${String(total%60).padStart(2,'0')}`;

   schedule.push({
    id:uid(),
    topicId:x.topicId,
    date:d,
    start:slot,
    end,
    kind:'CARRY_FORWARD'
   });

   placed = true;
   selectedDate = d;
   break;
  }

  target.setDate(target.getDate()+1);
 }

 save();
 renderTimetable();
 renderDashboard();

 toast(placed
  ? 'Moved to a future free slot'
  : 'No free slot found in the next 14 days'
 );
}

/* ==========================================
   SESSION MODAL
========================================== */

function populateTopicSelect() {
 $('#sessionTopic').innerHTML = topics.map(t=>`
  <option value="${escapeHtml(t.id)}">
   ${escapeHtml(t.code+' · '+t.title)}
  </option>
 `).join('');
}

function openSessionModal() {
 editingId = null;

 $('#modalTitle').textContent = 'Add study session';
 $('#sessionForm').reset();

 populateTopicSelect();

 $('#sessionDate').value = selectedDate;
 $('#modalBackdrop').classList.add('show');
}

/* ==========================================
   REVISION AND PYQ
========================================== */

function renderRevision() {
 const rev = history.filter(x=>x.type==='REVISION').length;
 const pyq = history.filter(x=>x.type==='PYQ').length;

 $('#revisionStats').innerHTML = `
  <div class="revision-stat">
   <b>${rev}</b>
   <small>REVISION SESSIONS</small>
  </div>
  <div class="revision-stat">
   <b>${pyq}</b>
   <small>PYQ PRACTICE LOGS</small>
  </div>
  <div class="revision-stat">
   <b>${history.length}</b>
   <small>TOTAL ACTIVITIES</small>
  </div>
 `;

 $('#historyCount').textContent = history.length+' entries';

 $('#activityHistory').innerHTML = history.length
  ? history.slice().reverse().slice(0,30).map(x=>{
     const t = getTopic(x.topicId);

     return `
      <div class="activity-item">
       <div class="activity-symbol">${x.type==='PYQ'?'▤':'↻'}</div>
       <div>
        <b>${escapeHtml(t?.title || 'Study topic')}</b>
        <small>
         ${escapeHtml(t?.subject || '')} · ${shortDate(x.date)}
         ${x.notes?' · '+escapeHtml(x.notes):''}
        </small>
       </div>
       <span class="activity-type">${escapeHtml(x.type)}</span>
      </div>
     `;
    }).join('')
  : '<div class="empty-state">Your revision and PYQ activity will show here.</div>';

 const sub = $('#activitySubject').value || SUBJECTS[0].code;

 $('#activitySubject').innerHTML = SUBJECTS.map(s=>`
  <option value="${s.code}" ${s.code===sub?'selected':''}>
   ${escapeHtml(s.name)}
  </option>
 `).join('');

 populateActivityTopics();
}

function populateActivityTopics() {
 const code = $('#activitySubject').value || SUBJECTS[0].code;

 $('#activityTopic').innerHTML = topics
  .filter(t=>t.code===code)
  .map(t=>`
   <option value="${escapeHtml(t.id)}">
    ${escapeHtml(t.title)}
   </option>
  `).join('');
}

/* ==========================================
   ANALYTICS
========================================== */

function renderAnalytics() {
 const s = stats();

 $('#analyticsPercent').textContent = s.pct+'%';
 $('#ringPercent').textContent = s.pct+'%';

 $('#analyticsRing').style.strokeDashoffset =
  364.4-(364.4*s.pct/100);

 $('#analyticsCaption').textContent =
  `${s.done} of ${topics.length} topics completed. Keep moving forward.`;

 $('#analyticsCards').innerHTML = `
  <div class="analytics-card">
   <b>${s.done}</b>
   <small>COMPLETED TOPICS</small>
  </div>
  <div class="analytics-card">
   <b>${s.progress}</b>
   <small>IN PROGRESS</small>
  </div>
  <div class="analytics-card">
   <b>${s.pending}</b>
   <small>YET TO START</small>
  </div>
 `;

 $('#analyticsSubjectList').innerHTML = SUBJECTS.map(x=>{
  const a = subjectStats(x.code);

  return `
   <div class="analytics-subject-row">
    <b>${escapeHtml(x.name)}</b>
    <div class="bar-track">
     <span style="width:${a.pct}%;background:${x.color}"></span>
    </div>
    <small>${a.pct}%</small>
   </div>
  `;
 }).join('');

 const best = SUBJECTS
  .map(x=>({...x,...subjectStats(x.code)}))
  .sort((a,b)=>b.pct-a.pct)[0];

 $('#studyInsight').textContent = s.done
  ? `${best.name} is currently your strongest subject at ${best.pct}%. You have ${s.pending} topics left to work through.`
  : 'Start by completing your first topic. Your progress will update automatically.';
}

/* ==========================================
   RENDER ALL
========================================== */

function renderAll() {
 renderDashboard();
 renderSubjects();
 renderTimetable();
 renderRevision();
 renderAnalytics();
}

/* ==========================================
   NAVIGATION
========================================== */

function navigate(page) {
 $$('.page').forEach(p=>{
  p.classList.toggle('active',p.id==='page-'+page);
 });

 $$('[data-page]').forEach(b=>{
  b.classList.toggle('active',b.dataset.page===page);
 });

 const names = {
  dashboard:'Dashboard',
  subjects:'My Subjects',
  timetable:'Timetable',
  revision:'Revision & PYQ',
  analytics:'Analytics',
  settings:'Settings & Backup'
 };

 $('#pageCrumb').textContent = names[page] || page;

 $('#sidebar').classList.remove('open');

 window.scrollTo({top:0,behavior:'smooth'});

 if (page==='timetable') renderTimetable();
}

/* ==========================================
   CSV EXPORT
========================================== */

function csvExport() {
 const lines = [
  ['Code','Subject','Unit','Topic','Status'],
  ...topics.map(t=>[
   t.code,
   t.subject,
   t.unit,
   t.title,
   statusText(t.status)
  ])
 ];

 const csv = lines.map(row=>
  row.map(v=>'"'+String(v??'').replace(/"/g,'""')+'"').join(',')
 ).join('\n');

 download(
  new Blob(['\ufeff'+csv],{type:'text/csv;charset=utf-8'}),
  'StudyTrackAI_Progress.csv'
 );
}

/* ==========================================
   DOWNLOAD HELPER
========================================== */

function download(blob,name) {
 const a = document.createElement('a');
 const url = URL.createObjectURL(blob);

 a.href = url;
 a.download = name;

 document.body.appendChild(a);
 a.click();
 a.remove();

 setTimeout(()=>URL.revokeObjectURL(url),1000);
}

/* ==========================================
   PROGRESS POSTER
========================================== */

function poster() {
 const c = document.createElement('canvas');

 c.width = 1080;
 c.height = 1350;

 const x = c.getContext('2d');

 const g = x.createLinearGradient(0,0,1080,1350);

 g.addColorStop(0,'#17163e');
 g.addColorStop(1,'#7057d8');

 x.fillStyle = g;
 x.fillRect(0,0,1080,1350);

 x.fillStyle = '#c5b8ff';
 x.font = 'bold 34px Arial';
 x.fillText('✦ STUDYTRACK AI',80,105);

 x.fillStyle = '#fff';
 x.font = 'bold 76px Arial';

 x.fillText('My study',80,260);
 x.fillText('progres
