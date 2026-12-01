const express = require('express');
const { createClient } = require('@supabase/supabase-js');
const { requireAuth } = require('../middleware/auth');

const router = express.Router();

function userClient(token) {
  return createClient(process.env.SUPABASE_URL, process.env.SUPABASE_ANON_KEY, {
    global: { headers: { Authorization: `Bearer ${token}` } },
    auth: { autoRefreshToken: false, persistSession: false }
  });
}

router.use(requireAuth);

router.get('/', async (req, res) => {
  const db = userClient(req.accessToken);
  const { data, error } = await db.from('tasks')
    .select('*').order('created_at', { ascending: false });
  if (error) return res.status(400).json({ error: error.message });
  res.json(data);
});

router.post('/', async (req, res) => {
  const { title, description = '', category = 'Geral', priority = 'media', due_date = null } = req.body || {};
  if (!title || typeof title !== 'string' || !title.trim()) {
    return res.status(400).json({ error: 'Informe o título da tarefa.' });
  }
  if (!['baixa', 'media', 'alta'].includes(priority)) {
    return res.status(400).json({ error: 'Prioridade inválida.' });
  }

  const db = userClient(req.accessToken);
  const { data, error } = await db.from('tasks').insert({
    user_id: req.user.id,
    title: title.trim(),
    description: String(description).trim(),
    category: String(category).trim() || 'Geral',
    priority,
    due_date: due_date || null
  }).select().single();

  if (error) return res.status(400).json({ error: error.message });
  res.status(201).json(data);
});

router.patch('/:id', async (req, res) => {
  const allowed = ['title', 'description', 'category', 'priority', 'status', 'due_date'];
  const changes = {};
  for (const key of allowed) {
    if (Object.prototype.hasOwnProperty.call(req.body || {}, key)) changes[key] = req.body[key];
  }
  if (changes.title !== undefined && (!String(changes.title).trim() || String(changes.title).length > 140)) {
    return res.status(400).json({ error: 'O título deve ter entre 1 e 140 caracteres.' });
  }
  if (changes.priority !== undefined && !['baixa', 'media', 'alta'].includes(changes.priority)) {
    return res.status(400).json({ error: 'Prioridade inválida.' });
  }
  if (changes.status !== undefined && !['pendente', 'em_andamento', 'concluida'].includes(changes.status)) {
    return res.status(400).json({ error: 'Status inválido.' });
  }
  changes.updated_at = new Date().toISOString();

  const db = userClient(req.accessToken);
  const { data, error } = await db.from('tasks')
    .update(changes).eq('id', req.params.id).select().single();
  if (error) return res.status(400).json({ error: error.message });
  res.json(data);
});

router.delete('/:id', async (req, res) => {
  const db = userClient(req.accessToken);
  const { error } = await db.from('tasks').delete().eq('id', req.params.id);
  if (error) return res.status(400).json({ error: error.message });
  res.status(204).end();
});

module.exports = router;
