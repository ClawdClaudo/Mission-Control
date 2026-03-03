const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

const DATA_FILE = path.join(__dirname, 'tasks.json');
const STATE_FILE = path.join(__dirname, '.watcher-state.json');

function readTasks() {
  try { return JSON.parse(fs.readFileSync(DATA_FILE, 'utf8')); }
  catch { return []; }
}

function readState() {
  try { return JSON.parse(fs.readFileSync(STATE_FILE, 'utf8')); }
  catch { return { seenIds: [] }; }
}

function saveState(state) {
  fs.writeFileSync(STATE_FILE, JSON.stringify(state));
}

function notify(msg) {
  try {
    execSync(`openclaw system event --text ${JSON.stringify(msg)} --mode now`);
  } catch(e) {
    console.error('Notify failed:', e.message);
  }
}

function check() {
  const tasks = readTasks();
  const state = readState();
  const seen = new Set(state.seenIds || []);

  const myTasks = tasks.filter(t => t.assignee === 'claudio');
  const newTasks = myTasks.filter(t => !seen.has(t.id));

  if (newTasks.length > 0) {
    newTasks.forEach(t => {
      const msg = `📋 Nova tarefa pra mim: "${t.title}" [${t.priority}] → ${t.column}`;
      console.log(msg);
      notify(msg);
      seen.add(t.id);
    });
    saveState({ seenIds: [...seen] });
  }

  // Check for column changes on my tasks
  const stateColumns = state.columns || {};
  let changed = false;
  myTasks.forEach(t => {
    if (stateColumns[t.id] && stateColumns[t.id] !== t.column) {
      const msg = `🔄 Tarefa "${t.title}" movida para: ${t.column}`;
      console.log(msg);
      notify(msg);
      changed = true;
    }
    stateColumns[t.id] = t.column;
  });

  if (changed || newTasks.length > 0) {
    saveState({ seenIds: [...seen], columns: stateColumns });
  } else {
    saveState({ seenIds: [...seen], columns: stateColumns });
  }
}

console.log('Watcher started. Monitoring tasks assigned to Claudio...');
check();
setInterval(check, 15000);
