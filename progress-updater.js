const fs = require('fs');
const path = require('path');
const http = require('http');

const TASKS_FILE = path.join(__dirname, 'tasks.json');
const API = 'http://localhost:3131/api/tasks';
const PROGRESS_STATE = path.join(__dirname, '.progress-state.json');

// Mapeamento de tarefas para progresso automático
const TASK_PROGRESSORS = {
  'barra de progresso': { target: 100, increment: 20, interval: 5000 },
  'trocar ícones': { target: 100, increment: 25, interval: 4000 },
  '2 shortcuts': { target: 100, increment: 15, interval: 6000 },
};

const log = (msg) => {
  const timestamp = new Date().toISOString();
  console.log(`[${timestamp}] ${msg}`);
};

const getTasks = () => {
  try {
    return JSON.parse(fs.readFileSync(TASKS_FILE, 'utf8'));
  } catch (e) {
    return [];
  }
};

const updateTaskProgress = async (taskId, newProgress) => {
  return new Promise((resolve, reject) => {
    const data = JSON.stringify({ progress: newProgress });
    const url = new URL(`${API}/${taskId}`);
    const options = {
      method: 'PUT',
      hostname: url.hostname,
      port: url.port,
      path: url.pathname,
      headers: {
        'Content-Type': 'application/json',
        'Content-Length': data.length,
      },
    };

    const req = http.request(options, (res) => {
      let body = '';
      res.on('data', (chunk) => (body += chunk));
      res.on('end', () => {
        if (res.statusCode === 200) {
          resolve(JSON.parse(body));
        } else {
          reject(new Error(`Status ${res.statusCode}`));
        }
      });
    });

    req.on('error', reject);
    req.write(data);
    req.end();
  });
};

const loadProgressState = () => {
  try {
    return JSON.parse(fs.readFileSync(PROGRESS_STATE, 'utf8'));
  } catch {
    return {};
  }
};

const saveProgressState = (state) => {
  fs.writeFileSync(PROGRESS_STATE, JSON.stringify(state, null, 2), 'utf8');
};

const processTask = async (task) => {
  const taskKey = task.title.toLowerCase();
  let progressor = null;

  // Tenta encontrar um matching progressor
  for (const [key, config] of Object.entries(TASK_PROGRESSORS)) {
    if (taskKey.includes(key.toLowerCase())) {
      progressor = config;
      break;
    }
  }

  if (!progressor) {
    log(`⚠️  "${task.title}" não tem progressor definido`);
    return;
  }

  const state = loadProgressState();
  const currentProgress = task.progress || 0;
  let newProgress = currentProgress + progressor.increment;

  if (newProgress > progressor.target) {
    newProgress = progressor.target;
  }

  if (newProgress !== currentProgress) {
    log(`📈 "${task.title}" → ${newProgress}%`);
    try {
      await updateTaskProgress(task.id, newProgress);
      state[task.id] = { lastProgress: newProgress, lastUpdate: new Date().toISOString() };
      saveProgressState(state);
    } catch (err) {
      log(`❌ Erro ao atualizar: ${err.message}`);
    }
  }
};

const check = async () => {
  const tasks = getTasks();
  const myTasks = tasks.filter(
    (t) => t.assignee === 'claudio' && t.column === 'andamento'
  );

  if (myTasks.length === 0) {
    log('✅ Nenhuma tarefa em andamento');
    return;
  }

  log(`🚀 Atualizando progresso de ${myTasks.length} tarefa(s)`);
  for (const task of myTasks) {
    await processTask(task);
  }
};

log('🔄 Progress Updater iniciado');
check();
setInterval(check, 10000);
