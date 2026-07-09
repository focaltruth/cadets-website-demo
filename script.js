// ══════════════════════════════════════════════
// STATE
// ══════════════════════════════════════════════
let currentMode = 'nvic';
let currentStep = 1;
let editingIndex = -1;
let editingTaskIndex = -1;

let builderState = {
  name: '',
  desc: '',
  mode: 'nvic',
  competences: [],
  tasks: []
};

let endorsements = [];
let compIdCounter = 0;
let profIdCounter = 0;


// ══════════════════════════════════════════════
// PROGRAM LIST FILTERING
// ══════════════════════════════════════════════
function applyFilters() {
  const searchVal  = (document.getElementById('search-input')?.value  || '').toLowerCase().trim();
  const statusVal  = document.getElementById('filter-status')?.value  || '';
  const yearVal    = parseInt(document.getElementById('filter-year')?.value || '0');

  // Mark dropdowns as active when a value is selected
  const statusSel = document.getElementById('filter-status');
  const yearSel   = document.getElementById('filter-year');
  if (statusSel) statusSel.classList.toggle('active-filter', !!statusVal);
  if (yearSel)   yearSel.classList.toggle('active-filter',   !!yearVal);

  const rows = document.querySelectorAll('.program-row');
  rows.forEach(row => {
    const name   = row.querySelector('.prog-name')?.textContent.toLowerCase() || '';
    const desc   = row.querySelector('.prog-desc')?.textContent.toLowerCase() || '';
    const status = row.dataset.status || '';
    const start  = parseInt(row.dataset.start || '0');
    const end    = parseInt(row.dataset.end   || '0');

    const matchSearch = !searchVal || name.includes(searchVal) || desc.includes(searchVal);
    const matchStatus = !statusVal || status === statusVal;
    const matchYear   = !yearVal   || (yearVal >= start && yearVal <= end);

    row.style.display = (matchSearch && matchStatus && matchYear) ? '' : 'none';
  });
}


// ══════════════════════════════════════════════
// APP-LEVEL NAVIGATION
// ══════════════════════════════════════════════
function switchApp(appId) {
  // Update app shells
  document.querySelectorAll('.app-shell').forEach(s => s.classList.remove('active'));
  document.getElementById('app-' + appId)?.classList.add('active');

  // Update nav items
  document.querySelectorAll('.global-nav-item').forEach(btn => btn.classList.remove('active'));
  document.getElementById('gnav-' + appId)?.classList.add('active');

  // Close profile menu if open
  closeProfileMenu();
}


// ══════════════════════════════════════════════
// PROFILE MENU
// ══════════════════════════════════════════════
function toggleProfileMenu(e) {
  e.stopPropagation();
  document.getElementById('profile-menu')?.classList.toggle('open');
}

function closeProfileMenu() {
  document.getElementById('profile-menu')?.classList.remove('open');
}

// Close profile menu on outside click
document.addEventListener('click', function(e) {
  const menu = document.getElementById('profile-menu');
  const trigger = document.querySelector('.profile-trigger');
  if (menu && !menu.contains(e.target) && !trigger?.contains(e.target)) {
    closeProfileMenu();
  }
});


// ══════════════════════════════════════════════
// VIEW TRANSITIONS (within Program Manager)
// ══════════════════════════════════════════════
function switchView(id) {
  document.querySelectorAll('#app-pm .view').forEach(v => v.classList.remove('active'));
  document.getElementById(id)?.classList.add('active');
}

function openProgram() { switchView('view-detail'); switchSection('overview', document.getElementById('nav-overview')); }
function goBack()       { switchView('view-list'); }
function backToDetail() { switchView('view-detail'); switchSection('stcw', document.getElementById('nav-stcw')); }

function openBuilder() {
  resetBuilder();
  switchView('view-builder');
  goToStep(1);
  document.getElementById('builder-bc').textContent = 'New endorsement';
}


// ══════════════════════════════════════════════
// MODAL
// ══════════════════════════════════════════════
function openNewProgModal()  { document.getElementById('modal-overlay').classList.add('open'); }
function closeNewProgModal() { document.getElementById('modal-overlay').classList.remove('open'); }

document.addEventListener('DOMContentLoaded', () => {
  document.getElementById('modal-overlay').addEventListener('click', function(e) {
    if (e.target === this) closeNewProgModal();
  });
  renderEndorsementCards();
});


// ══════════════════════════════════════════════
// DATE DISPLAY
// ══════════════════════════════════════════════
function updateDate(type, value) {
  if (!value) return;
  const date = new Date(value + 'T00:00:00');
  const formatted = date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  const display = document.getElementById(type + '-display');
  if (display) display.textContent = formatted;
}


// ══════════════════════════════════════════════
// TREE TOGGLE
// ══════════════════════════════════════════════
function toggleTree(id) {
  document.getElementById('children-' + id)?.classList.toggle('open');
  document.getElementById('chev-' + id)?.classList.toggle('open');
}


// ══════════════════════════════════════════════
// SECTION SWITCHING (detail view)
// ══════════════════════════════════════════════
const sections = ['overview','licenses','stcw','tamug','external','assessment'];
const bcMap = { overview:'Overview', licenses:'Licenses', stcw:'STCW Endorsements', tamug:'TAMUG Courses', external:'External Courses', assessment:'Assessment Groups' };

function switchSection(id, navEl) {
  sections.forEach(s => document.getElementById('section-' + s)?.classList.remove('active'));
  document.getElementById('section-' + id)?.classList.add('active');
  document.querySelectorAll('#view-detail .nav-item').forEach(i => i.classList.remove('active'));
  if (navEl) navEl.classList.add('active');
  const bc = document.getElementById('bc-section');
  if (bc) bc.textContent = bcMap[id] || 'Overview';

  const propsPanel = document.getElementById('props-panel');
  if (!propsPanel) return;
  if (id === 'overview') {
    propsPanel.style.display = 'none';
  } else {
    propsPanel.style.display = 'block';
    document.querySelectorAll('.ctx-block').forEach(b => b.classList.remove('active'));
    document.getElementById('ctx-' + id)?.classList.add('active');
  }
}

function toggleSum(id) {
  document.getElementById(id)?.classList.toggle('open');
  document.getElementById('arr-' + id)?.classList.toggle('open');
}


// ══════════════════════════════════════════════
// BUILDER RESET
// ══════════════════════════════════════════════
function resetBuilder() {
  currentStep      = 1;
  currentMode      = 'nvic';
  editingIndex     = -1;
  editingTaskIndex = -1;
  compIdCounter    = 0;
  profIdCounter    = 0;

  builderState = { name:'', desc:'', mode:'nvic', competences:[], tasks:[] };

  setValue('end-name', '');
  setValue('end-desc', '');

  clearTaskForm();
  selectMode('nvic');
  renderCompetenceCards();
  renderTaskList();
}


// ══════════════════════════════════════════════
// STEP NAVIGATION
// ══════════════════════════════════════════════
function goToStep(n) {
  currentStep = n;
  document.querySelectorAll('.bscreen').forEach(s => s.classList.remove('active'));
  document.getElementById('bscreen-' + n)?.classList.add('active');

  if (n === 3) {
    updateTaskCompDropdown();
    updateTaskPageSubtitle();
    updateTaskModeBadge();
    renderTaskList();
    const body = document.querySelector('.builder-zone2-body');
    if (body) body.scrollTop = 0;
  }
}


// ══════════════════════════════════════════════
// MODE SELECTION
// ══════════════════════════════════════════════
function selectMode(mode) {
  currentMode = mode;
  builderState.mode = mode;
  document.getElementById('mc-nvic')?.classList.toggle('selected', mode === 'nvic');
  document.getElementById('mc-tamug')?.classList.toggle('selected', mode === 'tamug');
  updateTaskModeBadge();
}

function updateTaskModeBadge() {
  const badge = document.getElementById('task-mode-badge-page');
  if (badge) {
    badge.className = currentMode === 'nvic' ? 'badge-nvic' : 'badge-tamug-mode';
    badge.textContent = currentMode === 'nvic' ? 'With NVIC' : 'Without NVIC';
  }
}

function updateTaskPageSubtitle() {
  const sub = document.getElementById('task-page-subtitle');
  const count = builderState.tasks.length;
  if (sub) {
    sub.textContent = count > 0
      ? `${count} task${count !== 1 ? 's' : ''} added — link each task to a competence and proficiency.`
      : 'Add tasks and link each one to a competence and proficiency.';
  }
}


// ══════════════════════════════════════════════
// COMPETENCE CARDS
// ══════════════════════════════════════════════
function addCompetenceCard() {
  const id = 'c' + (++compIdCounter);
  builderState.competences.push({ id, name: '', proficiencies: [] });
  renderCompetenceCards();
  setTimeout(() => {
    const input = document.getElementById('comp-edit-input-' + id);
    if (input) input.focus();
  }, 50);
}

function deleteCompetence(id) {
  if (!confirm('Delete this competence? All linked proficiencies and tasks will also be removed.')) return;
  builderState.competences = builderState.competences.filter(c => c.id !== id);
  builderState.tasks = builderState.tasks.filter(t => t.competenceId !== id);
  renderCompetenceCards();
  renderTaskList();
  validateBuildTasksButton();
  updateTaskCompDropdown();
}

function toggleCompetenceExpand(id) {
  document.getElementById('comp-body-' + id)?.classList.toggle('open');
  document.getElementById('comp-chev-' + id)?.classList.toggle('open');
}

function startEditCompetenceName(id) {
  const displayEl = document.getElementById('comp-name-display-' + id);
  const editEl    = document.getElementById('comp-name-edit-' + id);
  const input     = document.getElementById('comp-edit-input-' + id);
  if (displayEl) displayEl.style.display = 'none';
  if (editEl)    editEl.style.display = 'flex';
  if (input)     input.focus();
}

function saveCompetenceNameEdit(id) {
  const comp  = builderState.competences.find(c => c.id === id);
  const input = document.getElementById('comp-edit-input-' + id);
  if (!comp || !input) return;
  comp.name = input.value.trim();

  const displayEl = document.getElementById('comp-name-display-' + id);
  const editEl    = document.getElementById('comp-name-edit-' + id);
  const nameSpan  = document.getElementById('comp-name-text-' + id);

  if (nameSpan)  nameSpan.textContent = comp.name || 'Untitled competence';
  if (displayEl) displayEl.style.display = '';
  if (editEl)    editEl.style.display = 'none';

  validateBuildTasksButton();
  updateTaskCompDropdown();
}

function cancelCompetenceNameEdit(id) {
  const comp      = builderState.competences.find(c => c.id === id);
  const displayEl = document.getElementById('comp-name-display-' + id);
  const editEl    = document.getElementById('comp-name-edit-' + id);
  const input     = document.getElementById('comp-edit-input-' + id);
  if (comp && input) input.value = comp.name;
  if (displayEl) displayEl.style.display = '';
  if (editEl)    editEl.style.display = 'none';
}


// ══════════════════════════════════════════════
// PROFICIENCY
// ══════════════════════════════════════════════
function addProficiency(compId) {
  const comp = builderState.competences.find(c => c.id === compId);
  if (!comp) return;
  const id = 'p' + (++profIdCounter);
  comp.proficiencies.push({ id, header: '', description: '' });
  renderCompetenceCards();
  setTimeout(() => {
    document.getElementById('prof-edit-header-' + id)?.focus();
  }, 50);
}

function deleteProficiency(compId, profId) {
  if (!confirm('Delete this proficiency? Any tasks linked to it will also be removed.')) return;
  const comp = builderState.competences.find(c => c.id === compId);
  if (!comp) return;
  comp.proficiencies = comp.proficiencies.filter(p => p.id !== profId);
  builderState.tasks = builderState.tasks.filter(t => t.proficiencyId !== profId);
  renderCompetenceCards();
  renderTaskList();
  validateBuildTasksButton();
}

function startEditProficiency(profId) {
  const displayEl = document.getElementById('prof-display-' + profId);
  const editEl    = document.getElementById('prof-edit-form-' + profId);
  if (displayEl) displayEl.style.display = 'none';
  if (editEl)    { editEl.style.display = 'block'; editEl.querySelector('input')?.focus(); }
}

function saveEditProficiency(compId, profId) {
  const comp = builderState.competences.find(c => c.id === compId);
  if (!comp) return;
  const prof = comp.proficiencies.find(p => p.id === profId);
  if (!prof) return;

  const headerIn = document.getElementById('prof-edit-header-' + profId);
  const descIn   = document.getElementById('prof-edit-desc-' + profId);
  if (headerIn) prof.header      = headerIn.value.trim();
  if (descIn)   prof.description = descIn.value.trim();

  const hSpan = document.getElementById('prof-header-text-' + profId);
  const dSpan = document.getElementById('prof-desc-text-' + profId);
  if (hSpan) hSpan.textContent = prof.header      || 'Untitled proficiency';
  if (dSpan) dSpan.textContent = prof.description || '';

  document.getElementById('prof-display-' + profId).style.display = '';
  document.getElementById('prof-edit-form-' + profId).style.display = 'none';

  validateBuildTasksButton();
}

function cancelEditProficiency(compId, profId) {
  const comp = builderState.competences.find(c => c.id === compId);
  if (!comp) return;
  const prof = comp.proficiencies.find(p => p.id === profId);
  if (!prof) return;

  const headerIn = document.getElementById('prof-edit-header-' + profId);
  const descIn   = document.getElementById('prof-edit-desc-' + profId);
  if (headerIn) headerIn.value = prof.header;
  if (descIn)   descIn.value   = prof.description;

  document.getElementById('prof-display-' + profId).style.display = '';
  document.getElementById('prof-edit-form-' + profId).style.display = 'none';
}


// ══════════════════════════════════════════════
// RENDER COMPETENCE CARDS
// ══════════════════════════════════════════════
function renderCompetenceCards() {
  const container  = document.getElementById('competence-cards-list');
  const emptyState = document.getElementById('comp-empty-state');
  if (!container) return;

  Array.from(container.children).forEach(child => {
    if (child.id !== 'comp-empty-state') child.remove();
  });

  if (builderState.competences.length === 0) {
    if (emptyState) emptyState.style.display = '';
    return;
  }
  if (emptyState) emptyState.style.display = 'none';

  builderState.competences.forEach(comp => {
    const card = document.createElement('div');
    card.className = 'comp-card';
    card.id = 'comp-card-' + comp.id;
    const profCount = comp.proficiencies.length;
    const isNew = !comp.name;

    card.innerHTML = `
      <div class="comp-card-header" onclick="toggleCompetenceExpand('${comp.id}')">
        <div style="display:flex;align-items:center;gap:10px;flex:1;min-width:0;">
          <svg class="tree-chevron open" id="comp-chev-${comp.id}" viewBox="0 0 12 12" fill="none">
            <path d="M4 2l4 4-4 4" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>
          </svg>
          <div style="flex:1;min-width:0;">
            <div id="comp-name-display-${comp.id}" style="display:${isNew ? 'none' : ''};">
              <span id="comp-name-text-${comp.id}" style="font-size:14px;font-weight:500;color:var(--color-text-primary);">${escapeHTML(comp.name) || 'Untitled competence'}</span>
              <span style="font-size:12px;color:var(--color-text-tertiary);margin-left:8px;">${profCount} proficiencie${profCount !== 1 ? 's' : ''}</span>
            </div>
            <div id="comp-name-edit-${comp.id}" style="display:${isNew ? 'flex' : 'none'};align-items:center;gap:8px;" onclick="event.stopPropagation()">
              <input class="form-input" id="comp-edit-input-${comp.id}" type="text" value="${escapeHTML(comp.name)}" placeholder="Enter competence name..." style="flex:1;font-size:14px;padding:6px 10px;" onkeydown="if(event.key==='Enter')saveCompetenceNameEdit('${comp.id}')" />
              <button class="btn-primary" style="padding:6px 12px;font-size:13px;" onclick="saveCompetenceNameEdit('${comp.id}')">Save</button>
              <button class="btn-ghost" style="padding:6px 12px;font-size:13px;" onclick="cancelCompetenceNameEdit('${comp.id}')">Cancel</button>
            </div>
          </div>
        </div>
        <div style="display:flex;gap:6px;flex-shrink:0;" onclick="event.stopPropagation()">
          <button class="btn-edit-sm" onclick="startEditCompetenceName('${comp.id}')">Edit</button>
          <button class="btn-delete-sm" onclick="deleteCompetence('${comp.id}')">Delete</button>
        </div>
      </div>
      <div class="comp-card-body open" id="comp-body-${comp.id}">
        ${renderProficiencyRows(comp)}
        <div style="margin-top:12px;">
          <button class="btn-add-sm" onclick="addProficiency('${comp.id}')">+ Add proficiency</button>
        </div>
      </div>
    `;
    container.appendChild(card);
  });
}

function renderProficiencyRows(comp) {
  if (comp.proficiencies.length === 0) {
    return `<p style="font-size:13px;color:var(--color-text-tertiary);margin:0;font-style:italic;padding:4px 0;">No proficiencies yet. Add one below.</p>`;
  }
  return comp.proficiencies.map(prof => {
    const isNew = !prof.header;
    return `
      <div class="prof-row" id="prof-row-${prof.id}">
        <div id="prof-display-${prof.id}" style="display:${isNew ? 'none' : ''};">
          <div style="display:flex;align-items:flex-start;justify-content:space-between;gap:10px;">
            <div style="flex:1;min-width:0;">
              <p id="prof-header-text-${prof.id}" style="font-size:14px;font-weight:500;color:var(--color-text-primary);margin:0 0 4px;">${escapeHTML(prof.header) || 'Untitled proficiency'}</p>
              <p id="prof-desc-text-${prof.id}" style="font-size:13px;color:var(--color-text-secondary);margin:0;line-height:1.5;">${escapeHTML(prof.description)}</p>
            </div>
            <div style="display:flex;gap:4px;flex-shrink:0;">
              <button class="btn-edit-sm" onclick="startEditProficiency('${prof.id}')">Edit</button>
              <button class="btn-delete-sm" onclick="deleteProficiency('${comp.id}','${prof.id}')">Delete</button>
            </div>
          </div>
        </div>
        <div id="prof-edit-form-${prof.id}" style="display:${isNew ? 'block' : 'none'};">
          <div style="margin-bottom:10px;">
            <label class="form-label">Proficiency header / category</label>
            <input class="form-input" id="prof-edit-header-${prof.id}" type="text" value="${escapeHTML(prof.header)}" placeholder="e.g. Plan and conduct a passage..." />
          </div>
          <div style="margin-bottom:10px;">
            <label class="form-label">Proficiency description</label>
            <textarea class="form-input" id="prof-edit-desc-${prof.id}" rows="3" placeholder="Full STCW wording..." style="resize:none;">${escapeHTML(prof.description)}</textarea>
          </div>
          <div style="display:flex;gap:8px;">
            <button class="btn-primary" style="padding:6px 14px;font-size:13px;" onclick="saveEditProficiency('${comp.id}','${prof.id}')">Save</button>
            <button class="btn-ghost" style="padding:6px 14px;font-size:13px;" onclick="cancelEditProficiency('${comp.id}','${prof.id}')">Cancel</button>
          </div>
        </div>
      </div>
    `;
  }).join('');
}


// ══════════════════════════════════════════════
// VALIDATE BUILD TASKS BUTTON
// ══════════════════════════════════════════════
function validateBuildTasksButton() {
  const btn           = document.getElementById('btn-build-tasks');
  const footerSummary = document.getElementById('footer-summary');
  const footerDetail  = document.getElementById('footer-detail');

  const compCount = builderState.competences.filter(c => c.name).length;
  const profCount = builderState.competences.reduce((sum, c) => sum + c.proficiencies.filter(p => p.header).length, 0);
  const taskCount = builderState.tasks.length;
  const ready     = compCount >= 1 && profCount >= 1;

  if (btn) btn.disabled = !ready;

  if (footerSummary) {
    footerSummary.textContent = ready
      ? `${compCount} competence${compCount !== 1 ? 's' : ''}, ${profCount} proficiencie${profCount !== 1 ? 's' : ''}`
      : 'Add at least one competence and one proficiency to continue';
  }
  if (footerDetail) {
    footerDetail.textContent = taskCount > 0 ? `${taskCount} task${taskCount !== 1 ? 's' : ''} added` : '';
  }
}


// ══════════════════════════════════════════════
// TASK DROPDOWNS
// ══════════════════════════════════════════════
function updateTaskCompDropdown() {
  const select = document.getElementById('task-comp-select');
  if (!select) return;
  const current = select.value;
  select.innerHTML = '<option value="">— Select competence —</option>';
  builderState.competences.filter(c => c.name).forEach(c => {
    const opt = document.createElement('option');
    opt.value = c.id;
    opt.textContent = c.name;
    select.appendChild(opt);
  });
  if (current) select.value = current;
  onTaskCompChange();
}

function onTaskCompChange() {
  const compSelect = document.getElementById('task-comp-select');
  const profSelect = document.getElementById('task-prof-select');
  if (!compSelect || !profSelect) return;

  const compId = compSelect.value;
  profSelect.innerHTML = '';

  if (!compId) {
    profSelect.innerHTML = '<option value="">— Select competence first —</option>';
    return;
  }

  const comp = builderState.competences.find(c => c.id === compId);
  if (!comp) return;

  profSelect.innerHTML = '<option value="">— Select proficiency —</option>';
  comp.proficiencies.filter(p => p.header).forEach(p => {
    const opt = document.createElement('option');
    opt.value = p.id;
    opt.textContent = p.header;
    profSelect.appendChild(opt);
  });
}


// ══════════════════════════════════════════════
// ADD / EDIT / DELETE TASK
// ══════════════════════════════════════════════
function addTask() {
  const num       = document.getElementById('task-num')?.value.trim();
  const name      = document.getElementById('task-name')?.value.trim();
  const condition = document.getElementById('task-condition')?.value.trim();
  const behavior  = document.getElementById('task-behavior')?.value.trim();
  const standard  = document.getElementById('task-standard')?.value.trim();
  const compId    = document.getElementById('task-comp-select')?.value;
  const profId    = document.getElementById('task-prof-select')?.value;

  if (!num || !name) { showToast('Task number and task name are required.'); return; }
  if (!compId)       { showToast('Please link this task to a competence.'); return; }
  if (!profId)       { showToast('Please link this task to a proficiency.'); return; }

  if (editingTaskIndex >= 0) {
    builderState.tasks[editingTaskIndex] = { num, name, condition, behavior, standard, competenceId: compId, proficiencyId: profId };
    editingTaskIndex = -1;
    setTaskFormMode('add');
  } else {
    builderState.tasks.push({ num, name, condition, behavior, standard, competenceId: compId, proficiencyId: profId });
  }

  clearTaskForm();
  renderTaskList();
  validateBuildTasksButton();
  updateTaskPageSubtitle();
}

function editTask(index) {
  const task = builderState.tasks[index];
  if (!task) return;
  editingTaskIndex = index;

  setValue('task-num',       task.num);
  setValue('task-name',      task.name);
  setValue('task-condition', task.condition);
  setValue('task-behavior',  task.behavior);
  setValue('task-standard',  task.standard);

  const compSelect = document.getElementById('task-comp-select');
  if (compSelect) { compSelect.value = task.competenceId; onTaskCompChange(); }
  setTimeout(() => {
    const profSelect = document.getElementById('task-prof-select');
    if (profSelect) profSelect.value = task.proficiencyId;
  }, 20);

  setTaskFormMode('edit');
  document.getElementById('task-form-card')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

function cancelTaskEdit() {
  editingTaskIndex = -1;
  clearTaskForm();
  setTaskFormMode('add');
}

function deleteTask(index) {
  if (!confirm('Delete this task?')) return;
  builderState.tasks.splice(index, 1);
  if (editingTaskIndex === index) { editingTaskIndex = -1; clearTaskForm(); setTaskFormMode('add'); }
  renderTaskList();
  validateBuildTasksButton();
  updateTaskPageSubtitle();
}

function setTaskFormMode(mode) {
  const heading   = document.getElementById('task-form-heading');
  const submitBtn = document.getElementById('task-submit-btn');
  const cancelBtn = document.getElementById('task-cancel-edit-btn');
  if (mode === 'edit') {
    if (heading)   heading.textContent = 'Edit task';
    if (submitBtn) submitBtn.textContent = 'Save changes';
    if (cancelBtn) cancelBtn.style.display = '';
  } else {
    if (heading)   heading.textContent = 'Add a task';
    if (submitBtn) submitBtn.textContent = '+ Add task';
    if (cancelBtn) cancelBtn.style.display = 'none';
  }
}

function clearTaskForm() {
  ['task-num','task-name','task-condition','task-behavior','task-standard'].forEach(id => setValue(id, ''));
  const compSel = document.getElementById('task-comp-select');
  if (compSel) { compSel.value = ''; onTaskCompChange(); }
  editingTaskIndex = -1;
}

function setValue(id, val) {
  const el = document.getElementById(id);
  if (el) el.value = val;
}


// ══════════════════════════════════════════════
// RENDER TASK LIST
// ══════════════════════════════════════════════
function renderTaskList() {
  const listEl    = document.getElementById('task-list');
  const emptyEl   = document.getElementById('task-list-empty');
  const countEl   = document.getElementById('task-list-count');
  if (!listEl) return;

  const tasks = builderState.tasks;
  if (emptyEl) emptyEl.style.display = tasks.length === 0 ? '' : 'none';
  if (countEl) countEl.textContent = `${tasks.length} task${tasks.length !== 1 ? 's' : ''}`;

  listEl.innerHTML = tasks.map((task, i) => {
    const comp      = builderState.competences.find(c => c.id === task.competenceId);
    const prof      = comp?.proficiencies.find(p => p.id === task.proficiencyId);
    const isEditing = editingTaskIndex === i;

    return `
      <div class="task-row${isEditing ? ' editing' : ''}">
        <div style="display:flex;align-items:flex-start;justify-content:space-between;gap:10px;">
          <div style="flex:1;min-width:0;">
            <div style="display:flex;align-items:center;gap:8px;margin-bottom:4px;">
              <span style="font-size:13px;color:var(--maroon);font-weight:700;flex-shrink:0;">${escapeHTML(task.num)}</span>
              <span style="font-size:14px;color:var(--color-text-primary);font-weight:500;">${escapeHTML(task.name)}</span>
            </div>
            <div class="task-row-meta">
              ${comp ? `<span class="task-meta-chip">${escapeHTML(comp.name)}</span>` : ''}
              ${prof ? `<span class="task-meta-chip task-meta-chip-prof">${escapeHTML(prof.header)}</span>` : ''}
            </div>
            ${task.condition || task.behavior || task.standard ? `
              <div style="margin-top:8px;padding-top:8px;border-top:0.5px solid var(--color-border-tertiary);">
                ${task.condition ? `<p style="font-size:12px;color:var(--color-text-tertiary);margin:0 0 3px;line-height:1.5;"><strong>Condition:</strong> ${escapeHTML(task.condition)}</p>` : ''}
                ${task.behavior  ? `<p style="font-size:12px;color:var(--color-text-tertiary);margin:0 0 3px;line-height:1.5;"><strong>Behavior:</strong> ${escapeHTML(task.behavior)}</p>` : ''}
                ${task.standard  ? `<p style="font-size:12px;color:var(--color-text-tertiary);margin:0;line-height:1.5;"><strong>Standard:</strong> ${escapeHTML(task.standard)}</p>` : ''}
              </div>
            ` : ''}
          </div>
          <div style="display:flex;gap:4px;flex-shrink:0;">
            <button class="btn-edit-sm" onclick="editTask(${i})">Edit</button>
            <button class="btn-delete-sm" onclick="deleteTask(${i})">Delete</button>
          </div>
        </div>
      </div>
    `;
  }).join('');
}


// ══════════════════════════════════════════════
// FINISH & SAVE
// ══════════════════════════════════════════════
function finishBuilder() {
  const endName = document.getElementById('end-name')?.value.trim() || 'New Endorsement';
  const endDesc = document.getElementById('end-desc')?.value.trim() || '';

  const snapshot = JSON.parse(JSON.stringify(builderState));
  snapshot.name = endName;
  snapshot.desc = endDesc;
  snapshot.mode = currentMode;

  if (editingIndex >= 0) {
    endorsements[editingIndex] = snapshot;
  } else {
    endorsements.push(snapshot);
  }

  editingIndex = -1;
  renderEndorsementCards();
  backToDetail();
  switchSection('stcw', document.getElementById('nav-stcw'));
  showToast(endName + ' saved successfully');
}


// ══════════════════════════════════════════════
// RENDER ENDORSEMENT CARDS
// ══════════════════════════════════════════════
function renderEndorsementCards() {
  const cardsList  = document.getElementById('stcw-cards-list');
  const emptyState = document.getElementById('stcw-empty');
  const countEl    = document.getElementById('stcw-count');
  if (!cardsList) return;

  cardsList.innerHTML = '';

  endorsements.forEach((end, index) => {
    const modeBadge = end.mode === 'nvic'
      ? `<span class="badge-nvic">With NVIC</span>`
      : `<span class="badge-tamug-mode">Without NVIC</span>`;

    const compCount = end.competences?.length || 0;
    const taskCount = end.tasks?.length || 0;

    const card = document.createElement('div');
    card.className = 'item-card';
    card.style.display = 'block';

    card.innerHTML = `
      <div style="display:flex;align-items:flex-start;justify-content:space-between;gap:10px;margin-bottom:${compCount > 0 ? '14px' : '0'};">
        <div style="flex:1;min-width:0;">
          <div style="display:flex;align-items:center;gap:8px;margin-bottom:4px;">
            <p class="item-card-title" style="margin:0;">${escapeHTML(end.name)}</p>
            ${modeBadge}
          </div>
          <p class="item-card-desc">${escapeHTML(end.desc || 'No description provided.')}</p>
          <div style="display:flex;gap:14px;margin-top:7px;">
            <span style="font-size:12px;color:var(--color-text-tertiary);">${compCount} competence${compCount !== 1 ? 's' : ''}</span>
            <span style="font-size:12px;color:var(--color-text-tertiary);">${taskCount} task${taskCount !== 1 ? 's' : ''}</span>
          </div>
        </div>
        <div style="display:flex;gap:6px;flex-shrink:0;">
          <button class="btn-edit-sm" onclick="openBuilderEdit(${index})">Edit</button>
          <button class="btn-delete-sm" onclick="deleteEndorsement(${index})">Delete</button>
        </div>
      </div>
      ${compCount > 0 ? renderEndorsementSummary(end) : ''}
    `;
    cardsList.appendChild(card);
  });

  if (emptyState) emptyState.style.display = endorsements.length === 0 ? '' : 'none';

  const count = endorsements.length;
  if (countEl) countEl.textContent = count === 0
    ? 'No endorsements added yet'
    : `${count} endorsement${count !== 1 ? 's' : ''} in this program`;

  const navCount = document.getElementById('stcw-nav-count');
  if (navCount) navCount.textContent = count;

  updateOverviewStcwSummary();
  updateCtxStcwPanel();
}

function renderEndorsementSummary(end) {
  return `
    <div style="border-top:0.5px solid var(--color-border-tertiary);padding-top:12px;">
      ${end.competences.map(comp => `
        <div style="margin-bottom:14px;">
          <p style="font-size:12px;font-weight:600;color:var(--color-text-primary);margin:0 0 6px;text-transform:uppercase;letter-spacing:0.04em;">${escapeHTML(comp.name)}</p>
          ${comp.proficiencies.map(prof => {
            const profTasks = (end.tasks || []).filter(t => t.competenceId === comp.id && t.proficiencyId === prof.id);
            return `
              <div style="padding-left:14px;border-left:2px solid var(--color-border-tertiary);margin-bottom:10px;">
                <p style="font-size:13px;font-weight:500;color:var(--color-text-secondary);margin:0 0 2px;">${escapeHTML(prof.header)}</p>
                ${prof.description ? `<p style="font-size:12px;color:var(--color-text-tertiary);margin:0 0 6px;line-height:1.45;">${escapeHTML(prof.description)}</p>` : ''}
                ${profTasks.length > 0 ? `
                  <div style="margin-top:4px;">
                    ${profTasks.map(t => `
                      <div style="display:flex;gap:10px;padding:4px 0;border-bottom:0.5px solid var(--color-border-tertiary);">
                        <span style="font-size:12px;color:var(--maroon);font-weight:600;min-width:36px;flex-shrink:0;">${escapeHTML(t.num)}</span>
                        <span style="font-size:12px;color:var(--color-text-secondary);">${escapeHTML(t.name)}</span>
                      </div>
                    `).join('')}
                  </div>
                ` : ''}
              </div>
            `;
          }).join('')}
        </div>
      `).join('')}
    </div>
  `;
}

function updateOverviewStcwSummary() {
  const listEl  = document.getElementById('overview-stcw-list');
  const countEl = document.getElementById('overview-stcw-count');
  if (!listEl || !countEl) return;
  const count = endorsements.length;
  countEl.textContent = count === 0 ? '0 added' : `${count} added`;
  if (count === 0) {
    listEl.innerHTML = `<p style="font-size:13px;color:var(--color-text-tertiary);margin:0;font-style:italic;">No endorsements added yet.</p>`;
    return;
  }
  listEl.innerHTML = endorsements.map(e => `<div class="sum-item">${escapeHTML(e.name)}</div>`).join('');
}

function updateCtxStcwPanel() {
  const countEl = document.getElementById('ctx-stcw-count');
  const listEl  = document.getElementById('ctx-stcw-list');
  if (!countEl || !listEl) return;
  countEl.textContent = endorsements.length;
  if (endorsements.length === 0) {
    listEl.innerHTML = `<p style="font-size:13px;color:var(--color-text-tertiary);margin:0;font-style:italic;">None yet</p>`;
    return;
  }
  listEl.innerHTML = endorsements.map(e => `
    <div class="ctx-row">
      <span style="font-size:13px;color:var(--color-text-primary);">${escapeHTML(e.name)}</span>
      <span style="font-size:12px;color:var(--color-text-tertiary);">${e.tasks?.length || 0} tasks</span>
    </div>
  `).join('');
}


// ══════════════════════════════════════════════
// DELETE ENDORSEMENT
// ══════════════════════════════════════════════
function deleteEndorsement(index) {
  const end = endorsements[index];
  if (!end) return;
  if (!confirm(`Delete "${end.name}"? This cannot be undone.`)) return;
  endorsements.splice(index, 1);
  renderEndorsementCards();
  showToast(end.name + ' deleted');
}


// ══════════════════════════════════════════════
// EDIT ENDORSEMENT
// ══════════════════════════════════════════════
function openBuilderEdit(index) {
  const end = endorsements[index];
  if (!end) return;

  resetBuilder();
  editingIndex = index;

  builderState = JSON.parse(JSON.stringify(end));
  currentMode  = end.mode || 'nvic';

  builderState.competences.forEach(c => {
    const n = parseInt(c.id.replace('c',''));
    if (n > compIdCounter) compIdCounter = n;
    c.proficiencies.forEach(p => {
      const m = parseInt(p.id.replace('p',''));
      if (m > profIdCounter) profIdCounter = m;
    });
  });

  switchView('view-builder');
  setValue('end-name', end.name);
  setValue('end-desc', end.desc);
  selectMode(currentMode);
  document.getElementById('builder-bc').textContent = end.name || 'Edit endorsement';

  goToStep(1);
  renderCompetenceCards();
  validateBuildTasksButton();
  if (end.tasks && end.tasks.length > 0) renderTaskList();
}


// ══════════════════════════════════════════════
// TOAST
// ══════════════════════════════════════════════
function showToast(message) {
  let toast = document.getElementById('toast');
  if (!toast) {
    toast = document.createElement('div');
    toast.id = 'toast';
    Object.assign(toast.style, {
      position:'fixed', left:'50%', bottom:'24px',
      transform:'translateX(-50%)',
      background:'var(--color-text-primary)', color:'#fff',
      fontSize:'14px', padding:'10px 16px',
      borderRadius:'var(--border-radius-md)',
      zIndex:'500', boxShadow:'0 6px 20px rgba(0,0,0,0.18)',
      display:'none'
    });
    document.body.appendChild(toast);
  }
  toast.textContent = message;
  toast.style.display = 'block';
  setTimeout(() => { toast.style.display = 'none'; }, 2200);
}


// ══════════════════════════════════════════════
// ESCAPE HELPER
// ══════════════════════════════════════════════
function escapeHTML(value) {
  return String(value || '')
    .replaceAll('&','&amp;').replaceAll('<','&lt;')
    .replaceAll('>','&gt;').replaceAll('"','&quot;')
    .replaceAll("'","&#039;");
}