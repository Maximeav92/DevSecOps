'use strict';
const API_URL = '/api/tasks';
const $ = id => document.getElementById(id);
let tasks = [], filter = 'all', loaded = false, busy = false, action = null, toastTimer, monitoring = false;
const dialog = $('action-dialog');
async function request(url, options = {}) {
  const response = await fetch(url, { ...options, cache: 'no-store', headers: { 'Content-Type': 'application/json', ...options.headers } });
  if (!response.ok) {
    const data = await response.json().catch(() => ({}));
    throw new Error(typeof data.error === 'string' ? data.error : `Erreur HTTP ${response.status}`);
  }
  return response.status === 204 ? null : response.json();
}
function showError(message, target = $('error-message')) { target.textContent = message || ''; target.hidden = !message; }
function notify(message) { clearTimeout(toastTimer); $('toast').textContent = message; $('toast').hidden = false; toastTimer = setTimeout(() => { $('toast').hidden = true; }, 3500); }
function updateStats() {
  const done = tasks.filter(t => t.terminee).length;
  $('total').textContent = tasks.length; $('pending').textContent = tasks.length - done; $('completed').textContent = done;
  const percent = tasks.length ? Math.round(done / tasks.length * 100) : 0;
  $('percent').textContent = `${percent} %`; $('progress').value = percent;
}
function button(text, cls, handler) { const b = document.createElement('button'); b.type = 'button'; b.className = cls; b.textContent = text; b.addEventListener('click', handler); return b; }
function render() {
  if (!loaded) return;
  updateStats();
  const query = $('search').value.trim().toLocaleLowerCase('fr');
  const visible = tasks.filter(t => (filter === 'all' || (filter === 'completed' ? t.terminee : !t.terminee)) && t.titre.toLocaleLowerCase('fr').includes(query));
  $('visible-count').textContent = `${visible.length} tâche${visible.length > 1 ? 's' : ''}`;
  $('task-list').replaceChildren();
  if (!visible.length) { const li = document.createElement('li'); li.className = 'empty-message'; li.textContent = tasks.length ? 'Aucune tâche ne correspond à ce filtre.' : 'Aucune tâche pour le moment. Ajoutez votre premier objectif !'; $('task-list').append(li); }
  for (const t of visible) {
    const li = document.createElement('li'); li.className = t.terminee ? 'task completed' : 'task';
    const check = document.createElement('input'); check.type = 'checkbox'; check.checked = t.terminee; check.setAttribute('aria-label', `Marquer ${t.titre} comme ${t.terminee ? 'en cours' : 'terminée'}`);
    check.addEventListener('change', () => { const next = check.checked; if (busy) { check.checked = t.terminee; return; } execute(async () => { try { await updateTask(t.id, t.titre, next); } catch (e) { check.checked = t.terminee; throw e; } }, next ? 'Tâche terminée.' : 'Tâche réouverte.'); });
    const content = document.createElement('div'); content.className = 'task-content';
    const title = document.createElement('span'); title.className = 'task-title'; title.textContent = t.titre;
    const date = document.createElement('small'); const d = new Date(t.date_creation); date.textContent = Number.isNaN(d.getTime()) ? '' : d.toLocaleString('fr-FR'); content.append(title, date);
    const actions = document.createElement('div'); actions.className = 'task-actions';
    const edit = button('Modifier', 'edit-button', () => openDialog('edit', t)); const del = button('Supprimer', 'delete-button', () => openDialog('delete', t));
    edit.setAttribute('aria-label', `Modifier ${t.titre}`); del.setAttribute('aria-label', `Supprimer ${t.titre}`); actions.append(edit, del); li.append(check, content, actions); $('task-list').append(li);
  }
  setControls();
}
function setControls() { document.querySelectorAll('#task-form button,#task-form input,#task-list button,#task-list input,#refresh,#dialog-confirm,#dialog-cancel,#dialog-close,#edit-title').forEach(el => { el.disabled = busy; }); }
async function loadTasks() { tasks = await request(API_URL); loaded = true; render(); }
async function execute(work, success, errorTarget = $('error-message')) {
  if (busy) return false;
  busy = true; setControls(); showError('', errorTarget);
  try { await work(); if (success) notify(success); return true; }
  catch (error) { showError(error.message, errorTarget); if (!loaded) { const li = document.createElement('li'); li.className = 'empty-message'; li.textContent = 'Impossible de charger les tâches. Réessayez avec Actualiser.'; $('task-list').replaceChildren(li); } return false; }
  finally { busy = false; setControls(); }
}
async function updateTask(id, titre, terminee) { await request(`${API_URL}/${id}`, { method:'PUT', body:JSON.stringify({titre,terminee}) }); await loadTasks(); }
async function deleteTask(id) { await request(`${API_URL}/${id}`, {method:'DELETE'}); await loadTasks(); }
$('task-form').addEventListener('submit', event => { event.preventDefault(); const titre = $('task-title').value.trim(); if (!titre || busy) return; execute(async () => { await request(API_URL, {method:'POST',body:JSON.stringify({titre})}); $('task-title').value = ''; await loadTasks(); }, 'Tâche ajoutée.'); });
$('search').addEventListener('input', render);
document.querySelectorAll('[data-filter]').forEach(b => b.addEventListener('click', () => { filter = b.dataset.filter; document.querySelectorAll('[data-filter]').forEach(x => x.setAttribute('aria-pressed', String(x === b))); render(); }));
function openDialog(kind, task) {
  if (busy) return; action = {kind,task}; const editing = kind === 'edit';
  $('dialog-title').textContent = editing ? 'Modifier la tâche' : 'Supprimer la tâche';
  $('dialog-description').textContent = editing ? 'Donnez un nouveau titre à cette tâche.' : `Supprimer « ${task.titre} » ? Cette action est définitive.`;
  $('edit-label').hidden = !editing; $('edit-title').hidden = !editing; $('edit-title').required = editing; $('edit-title').value = editing ? task.titre : '';
  $('dialog-confirm').textContent = editing ? 'Enregistrer' : 'Supprimer'; $('dialog-confirm').className = editing ? 'primary' : 'danger'; showError('', $('dialog-error')); dialog.showModal(); (editing ? $('edit-title') : $('dialog-cancel')).focus();
}
function closeDialog() { if (!busy) { dialog.close(); action = null; } }
$('dialog-close').addEventListener('click', closeDialog); $('dialog-cancel').addEventListener('click', closeDialog); dialog.addEventListener('cancel', e => { e.preventDefault(); closeDialog(); });
$('action-form').addEventListener('submit', async e => { e.preventDefault(); if (!action || busy) return; const {kind,task} = action; const titre = $('edit-title').value.trim(); if (kind === 'edit' && !titre) { showError('Le titre ne peut pas être vide.', $('dialog-error')); return; } const ok = await execute(() => kind === 'edit' ? updateTask(task.id,titre,task.terminee) : deleteTask(task.id), kind === 'edit' ? 'Tâche modifiée.' : 'Tâche supprimée.', $('dialog-error')); if (ok) closeDialog(); });
async function probe(url, id) { const el = $(id); try { const r = await fetch(url,{cache:'no-store',signal:AbortSignal.timeout(4500)}); el.dataset.state = r.ok ? 'up' : 'down'; el.textContent = r.ok ? `Disponible · HTTP ${r.status}` : `Non disponible · HTTP ${r.status}`; } catch { el.dataset.state = 'down'; el.textContent = 'Injoignable'; } }
async function loadHostname() { let hostname = 'Indisponible'; try { const data = await request('/api/info',{cache:'no-store',signal:AbortSignal.timeout(4500)}); hostname = data.hostname || 'Indisponible'; } catch {} $('hostname').textContent = hostname; $('footer-hostname').textContent = hostname; }
async function monitor() { if (monitoring) return; monitoring = true; try { await Promise.all([probe('/healthz','health-status'),probe('/readyz','ready-status'),loadHostname()]); } finally { monitoring = false; } }
$('refresh').addEventListener('click', () => { execute(loadTasks); monitor(); });
// Preserve the existing versioned Docker build and reflect its injected banner.
if (document.body.firstElementChild?.textContent.trim() === 'TaskBoard - Version 1.1.0') { $('version').textContent = 'v1.1.0'; $('footer-version').textContent = '1.1.0'; }
execute(loadTasks); monitor(); setInterval(monitor, 10000);
