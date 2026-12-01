(() => {
  const cfg = window.TASKFLOW_CONFIG || {};
  const $ = (id) => document.getElementById(id);
  const clientReady = cfg.SUPABASE_URL && cfg.SUPABASE_ANON_KEY &&
    !cfg.SUPABASE_URL.includes('COLE_') && !cfg.SUPABASE_ANON_KEY.includes('COLE_');
  const supabase = clientReady ? window.supabase.createClient(cfg.SUPABASE_URL, cfg.SUPABASE_ANON_KEY) : null;
  let session = null, tasks = [], activeFilter = 'all', authMode = 'login';

  function message(el, text, error = false) {
    el.textContent = text;
    el.classList.toggle('error', error);
  }
  function toast(text, error = false) {
    const el = $('toast'); el.textContent = text; el.classList.toggle('error', error);
    el.classList.add('show'); setTimeout(() => el.classList.remove('show'), 2800);
  }
  function setAuthMode(mode) {
    authMode = mode;
    $('authSubmit').textContent = mode === 'login' ? 'Entrar' : 'Criar minha conta';
    $('authSwitchText').textContent = mode === 'login' ? 'Ainda não tem conta?' : 'Já tem uma conta?';
    $('toggleAuth').textContent = mode === 'login' ? 'Criar conta' : 'Fazer login';
    $('password').autocomplete = mode === 'login' ? 'current-password' : 'new-password';
    message($('authMessage'), '');
  }
  function showApp() {
    $('authView').classList.add('hidden'); $('appView').classList.remove('hidden');
    const email = session.user.email || 'Usuário';
    $('userEmail').textContent = email; $('avatar').textContent = email[0].toUpperCase();
    $('firstName').textContent = email.split('@')[0].split(/[._-]/)[0];
    const now = new Date();
    $('dateChip').textContent = now.toLocaleDateString('pt-BR', { weekday: 'long', day: '2-digit', month: 'long' });
    $('todayLabel').textContent = now.toLocaleDateString('pt-BR', { weekday: 'long', day: '2-digit', month: 'long' }).toUpperCase();
    loadTasks();
  }
  async function api(path, options = {}) {
    const { data } = await supabase.auth.getSession();
    const token = data.session?.access_token;
    const response = await fetch(`${cfg.API_BASE_URL}${path}`, {
      ...options,
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}`, ...(options.headers || {}) }
    });
    if (response.status === 204) return null;
    const body = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(body.error || 'Não foi possível concluir a operação.');
    return body;
  }
  async function loadTasks() {
    $('taskList').innerHTML = '<div class="empty-state">Carregando tarefas...</div>';
    try { tasks = await api('/api/tasks'); render(); }
    catch (e) { $('taskList').innerHTML = `<div class="empty-state">${escapeHtml(e.message)}</div>`; }
  }
  function escapeHtml(value = '') {
    return String(value).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  }
  function render() {
    const counts = {
      total: tasks.length,
      pendente: tasks.filter(t => t.status === 'pendente').length,
      em_andamento: tasks.filter(t => t.status === 'em_andamento').length,
      concluida: tasks.filter(t => t.status === 'concluida').length
    };
    $('totalCount').textContent = counts.total; $('pendingCount').textContent = counts.pendente;
    $('progressCount').textContent = counts.em_andamento; $('doneCount').textContent = counts.concluida;
    const term = $('searchInput').value.trim().toLowerCase(), priority = $('priorityFilter').value;
    const filtered = tasks.filter(t => (activeFilter === 'all' || t.status === activeFilter) &&
      (priority === 'all' || t.priority === priority) &&
      (`${t.title} ${t.description} ${t.category}`).toLowerCase().includes(term));
    $('listTitle').textContent = activeFilter === 'all' ? 'Minhas tarefas' :
      ({pendente:'Tarefas pendentes', em_andamento:'Em andamento', concluida:'Tarefas concluídas'}[activeFilter]);
    $('taskList').innerHTML = filtered.length ? filtered.map(t => `
      <article class="task-row">
        <div class="task-name"><span class="task-check ${t.status === 'concluida' ? 'checked' : ''}" data-action="complete" data-id="${t.id}">${t.status === 'concluida' ? '✓' : ''}</span><div><strong class="${t.status === 'concluida' ? 'completed' : ''}">${escapeHtml(t.title)}</strong><small>${escapeHtml(t.description || 'Sem descrição')}</small></div></div>
        <span class="category">${escapeHtml(t.category)}</span>
        <span class="due-date">${t.due_date ? new Date(`${t.due_date}T12:00:00`).toLocaleDateString('pt-BR') : '—'}</span>
        <span><i class="pill priority-${t.priority}">${({baixa:'Baixa',media:'Média',alta:'Alta'})[t.priority]}</i></span>
        <span><i class="pill status-${t.status}">${({pendente:'Pendente',em_andamento:'Em andamento',concluida:'Concluída'})[t.status]}</i></span>
        <span class="row-actions"><button class="icon-btn" title="Editar" data-action="edit" data-id="${t.id}">✎</button><button class="icon-btn danger" title="Excluir" data-action="delete" data-id="${t.id}">⌫</button></span>
      </article>`).join('') : '<div class="empty-state"><span>✦</span><strong>Nenhuma tarefa encontrada</strong><small>Adicione uma tarefa ou ajuste os filtros.</small></div>';
  }
  function openModal(task = null) {
    $('taskForm').reset(); $('taskId').value = task?.id || '';
    $('modalTitle').textContent = task ? 'Editar tarefa' : 'Nova tarefa';
    $('taskTitle').value = task?.title || ''; $('taskDescription').value = task?.description || '';
    $('taskCategory').value = task?.category || 'Geral'; $('taskDue').value = task?.due_date || '';
    $('taskPriority').value = task?.priority || 'media'; $('taskStatus').value = task?.status || 'pendente';
    message($('taskMessage'), ''); $('taskModal').classList.remove('hidden'); $('taskTitle').focus();
  }
  function closeModal() { $('taskModal').classList.add('hidden'); }
  async function saveTask(event) {
    event.preventDefault();
    const id = $('taskId').value;
    const payload = { title: $('taskTitle').value, description: $('taskDescription').value,
      category: $('taskCategory').value, due_date: $('taskDue').value || null,
      priority: $('taskPriority').value, status: $('taskStatus').value };
    try {
      $('saveTaskBtn').disabled = true;
      await api(id ? `/api/tasks/${id}` : '/api/tasks', { method: id ? 'PATCH' : 'POST', body: JSON.stringify(payload) });
      closeModal(); toast(id ? 'Tarefa atualizada!' : 'Tarefa criada!'); await loadTasks();
    } catch (e) { message($('taskMessage'), e.message, true); }
    finally { $('saveTaskBtn').disabled = false; }
  }
  async function handleTaskAction(event) {
    const btn = event.target.closest('[data-action]'); if (!btn) return;
    const task = tasks.find(t => t.id === btn.dataset.id); if (!task) return;
    try {
      if (btn.dataset.action === 'edit') return openModal(task);
      if (btn.dataset.action === 'delete') {
        if (!confirm(`Excluir a tarefa "${task.title}"?`)) return;
        await api(`/api/tasks/${task.id}`, { method: 'DELETE' }); toast('Tarefa excluída.'); await loadTasks();
      }
      if (btn.dataset.action === 'complete') {
        const next = task.status === 'concluida' ? 'pendente' : 'concluida';
        await api(`/api/tasks/${task.id}`, { method: 'PATCH', body: JSON.stringify({ status: next }) });
        toast(next === 'concluida' ? 'Tarefa concluída!' : 'Tarefa reaberta.'); await loadTasks();
      }
    } catch (e) { toast(e.message, true); }
  }

  $('toggleAuth').addEventListener('click', () => setAuthMode(authMode === 'login' ? 'signup' : 'login'));
  $('authForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!supabase) return message($('authMessage'), 'Configure a URL e a chave pública do Supabase em js/config.js.', true);
    const email = $('email').value, password = $('password').value;
    $('authSubmit').disabled = true;
    try {
      const result = authMode === 'login'
        ? await supabase.auth.signInWithPassword({ email, password })
        : await supabase.auth.signUp({ email, password });
      if (result.error) throw result.error;
      if (authMode === 'signup' && !result.data.session) {
        message($('authMessage'), 'Conta criada! Confirme seu e-mail e depois faça login.');
      } else {
        session = result.data.session; showApp();
      }
    } catch (err) { message($('authMessage'), err.message, true); }
    finally { $('authSubmit').disabled = false; }
  });
  $('logoutBtn').addEventListener('click', async () => { await supabase.auth.signOut(); session = null; $('appView').classList.add('hidden'); $('authView').classList.remove('hidden'); });
  $('newTaskTop').addEventListener('click', () => openModal());
  $('taskForm').addEventListener('submit', saveTask);
  $('taskList').addEventListener('click', handleTaskAction);
  $('searchInput').addEventListener('input', render); $('priorityFilter').addEventListener('change', render);
  document.querySelectorAll('[data-filter]').forEach(btn => btn.addEventListener('click', () => {
    activeFilter = btn.dataset.filter;
    document.querySelectorAll('[data-filter]').forEach(x => x.classList.toggle('active', x === btn));
    render();
  }));
  document.querySelectorAll('[data-close]').forEach(btn => btn.addEventListener('click', closeModal));
  document.addEventListener('keydown', e => { if (e.key === 'Escape') closeModal(); });

  if (!clientReady) message($('authMessage'), 'Antes de começar, configure a URL e a chave pública do Supabase em frontend/js/config.js.', true);
  else supabase.auth.getSession().then(({ data }) => {
    session = data.session;
    if (session) showApp();
  });
})();
