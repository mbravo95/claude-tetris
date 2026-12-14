// Records (Top 5, best combo, max lines) stored in localStorage.
'use strict';

// ---- Records (top 5 with player names, best combo, max lines) ----
function emptyRecords() {
  return { scores: [], bestCombo: 0, maxLines: 0 };
}

function validEntry(s) {
  return s && typeof s.name === 'string' && Number.isFinite(s.score) && Number.isFinite(s.level)
    && Number.isFinite(s.lines) && typeof s.date === 'string';
}

// One-time import of the legacy anonymous top 10 (no name, no lines)
function migrateOldScores() {
  const rec = emptyRecords();
  try {
    const old = JSON.parse(localStorage.getItem(OLD_SCORES_KEY));
    if (!Array.isArray(old)) return rec;
    rec.scores = old
      .filter(s => s && Number.isFinite(s.score) && Number.isFinite(s.level) && typeof s.date === 'string')
      .map(s => ({ name: '—', score: s.score, level: s.level, lines: 0, date: s.date }))
      .sort((a, b) => b.score - a.score)
      .slice(0, MAX_RECORDS);
    writeRecords(rec);
    localStorage.removeItem(OLD_SCORES_KEY);
  } catch (e) { /* storage unavailable or corrupt */ }
  return rec;
}

function loadRecords() {
  try {
    const raw = localStorage.getItem(RECORDS_KEY);
    if (raw === null) return migrateOldScores();
    const data = JSON.parse(raw);
    if (!data || !Array.isArray(data.scores)) return emptyRecords();
    return {
      scores: data.scores.filter(validEntry).slice(0, MAX_RECORDS),
      bestCombo: Number.isFinite(data.bestCombo) ? data.bestCombo : 0,
      maxLines: Number.isFinite(data.maxLines) ? data.maxLines : 0,
    };
  } catch (e) {
    return emptyRecords();
  }
}

function writeRecords(rec) {
  try { localStorage.setItem(RECORDS_KEY, JSON.stringify(rec)); } catch (e) { /* storage unavailable */ }
}

function savedName() {
  try { return localStorage.getItem(NAME_KEY) || ''; } catch (e) { return ''; }
}

// Fills a list + stats line. While a name is pending, the new entry is previewed at its rank.
function renderRecords(listEl, statsEl) {
  const rec = loadRecords();
  const rows = rec.scores.slice();
  if (pendingEntry) {
    const at = rows.filter(s => s.score >= pendingEntry.score).length;
    rows.splice(at, 0, { name: '…', ...pendingEntry });
  }
  listEl.textContent = '';
  if (rows.length === 0) {
    const li = document.createElement('li');
    li.className = 'scores-empty';
    li.textContent = 'Todavía no hay récords';
    listEl.appendChild(li);
  }
  rows.slice(0, MAX_RECORDS).forEach(s => {
    const li = document.createElement('li');
    const highlight = (pendingEntry && s.date === pendingEntry.date) || (lastSavedDate && s.date === lastSavedDate);
    if (highlight) li.className = 'scores-current';
    li.textContent = `${s.name} — ${s.score.toLocaleString()} · Nv ${s.level} · ${s.lines} lín.`;
    listEl.appendChild(li);
  });
  statsEl.textContent = `Mejor combo: x${rec.bestCombo}${newBestCombo ? ' ¡Nuevo!' : ''}`
    + ` · Máx. líneas: ${rec.maxLines}${newMaxLines ? ' ¡Nuevo!' : ''}`;
}

function refreshRecordsViews() {
  renderRecords(recordsList, recordsStats);
  renderRecords(scoresList, scoresStats);
}

function showRecordsBox() {
  recordsBox.classList.remove('hidden');
  refreshRecordsViews();
}

// Stores the pending entry with the typed name (called on submit or when restarting)
function commitEntry(rawName) {
  if (!pendingEntry) return;
  const name = rawName.trim().slice(0, MAX_NAME_LEN) || DEFAULT_NAME;
  const entry = { name, ...pendingEntry };
  pendingEntry = null;
  const rec = loadRecords();
  rec.scores.push(entry);
  rec.scores.sort((a, b) => b.score - a.score); // stable: ties keep the older record first
  rec.scores.length = Math.min(rec.scores.length, MAX_RECORDS);
  writeRecords(rec);
  lastSavedDate = entry.date;
  try { localStorage.setItem(NAME_KEY, name); } catch (e) { /* storage unavailable */ }
  nameForm.classList.add('hidden');
  refreshRecordsViews();
}

function disarmReset(btn) {
  delete btn.dataset.armed;
  btn.textContent = 'Borrar récords';
}

function resetRecords() {
  try { localStorage.removeItem(RECORDS_KEY); } catch (e) { /* storage unavailable */ }
  pendingEntry = null;
  lastSavedDate = null;
  newBestCombo = false;
  newMaxLines = false;
  nameForm.classList.add('hidden');
  refreshRecordsViews();
}
