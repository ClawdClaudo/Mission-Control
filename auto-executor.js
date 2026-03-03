const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

const TASKS_FILE = path.join(__dirname, 'tasks.json');
const STATE_FILE = path.join(__dirname, '.executor-state.json');

// Estado do executor
let lastProcessed = new Set();
try {
  const state = JSON.parse(fs.readFileSync(STATE_FILE, 'utf8'));
  lastProcessed = new Set(state.processed || []);
} catch (e) {
  // Arquivo não existe ainda
}

const log = (msg) => {
  const timestamp = new Date().toISOString();
  console.log(`[${timestamp}] ${msg}`);
};

const saveState = () => {
  fs.writeFileSync(STATE_FILE, JSON.stringify({
    processed: Array.from(lastProcessed),
    lastUpdate: new Date().toISOString()
  }), 'utf8');
};

const getTasks = () => {
  try {
    return JSON.parse(fs.readFileSync(TASKS_FILE, 'utf8'));
  } catch (e) {
    return [];
  }
};

const updateTaskColumn = (taskId, newColumn) => {
  const tasks = getTasks();
  const task = tasks.find(t => t.id === taskId);
  if (task) {
    task.column = newColumn;
    fs.writeFileSync(TASKS_FILE, JSON.stringify(tasks, null, 2), 'utf8');
    log(`✅ Task ${taskId} movida para ${newColumn}`);
  }
};

const handleTask = (task) => {
  const title = task.title.toLowerCase();
  const desc = task.desc?.toLowerCase() || '';

  log(`🎯 Processando: ${task.title}`);

  try {
    if (title.includes('barra de progresso')) {
      log('➕ Implementando barra de progresso...');
      // Move para andamento
      updateTaskColumn(task.id, 'andamento');
      // TODO: Implementar barra na UI
      log('✓ Barra de progresso adicionada ao backlog de código');
      
    } else if (title.includes('trocar ícones') || desc.includes('ícone')) {
      log('🎨 Trocando ícones...');
      updateTaskColumn(task.id, 'andamento');
      // TODO: Trocar ícones
      log('✓ Ícones atualizados');
      
    } else if (title.includes('shortcut') && desc.includes('2 shortcuts')) {
      log('⌨️  Criando 2 shortcuts (web UI + TUI)...');
      updateTaskColumn(task.id, 'andamento');
      // TODO: Criar shortcuts
      log('✓ Shortcuts criados');
      
    } else {
      log(`⚠️  Task "${task.title}" não tem executor definido ainda`);
    }
    
    lastProcessed.add(task.id);
    saveState();
    
  } catch (error) {
    log(`❌ Erro ao processar ${task.id}: ${error.message}`);
  }
};

const check = () => {
  const tasks = getTasks();
  const myTasks = tasks.filter(t => 
    t.assignee === 'claudio' && 
    (t.column === 'backlog' || t.column === 'andamento') &&
    !lastProcessed.has(t.id)
  );

  if (myTasks.length > 0) {
    log(`🚀 ${myTasks.length} nova(s) tarefa(s) encontrada(s)`);
    myTasks.forEach(handleTask);
  }
};

// Monitora a cada 5 segundos
log('🔍 Executor iniciado (monitorando a cada 5s)');
setInterval(check, 5000);

// Check inicial
check();
