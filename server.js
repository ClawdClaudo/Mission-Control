const http = require('http');
const fs = require('fs');
const path = require('path');

const DATA_FILE = path.join(__dirname, 'tasks.json');
const PORT = 3131;

function readTasks() {
  try { return JSON.parse(fs.readFileSync(DATA_FILE, 'utf8')); }
  catch { return []; }
}

function writeTasks(tasks) {
  fs.writeFileSync(DATA_FILE, JSON.stringify(tasks, null, 2));
}

const server = http.createServer((req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') { res.writeHead(204); res.end(); return; }

  const url = new URL(req.url, `http://localhost:${PORT}`);

  // Serve static files
  if (req.method === 'GET' && url.pathname === '/') {
    res.writeHead(200, { 'Content-Type': 'text/html' });
    res.end(fs.readFileSync(path.join(__dirname, 'index.html')));
    return;
  }

  // API: GET tasks
  if (req.method === 'GET' && url.pathname === '/api/tasks') {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify(readTasks()));
    return;
  }

  // API: POST task
  if (req.method === 'POST' && url.pathname === '/api/tasks') {
    let body = '';
    req.on('data', d => body += d);
    req.on('end', () => {
      const task = JSON.parse(body);
      const tasks = readTasks();
      tasks.push(task);
      writeTasks(tasks);
      res.writeHead(201, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify(task));
    });
    return;
  }

  // API: PUT task
  if (req.method === 'PUT' && url.pathname.startsWith('/api/tasks/')) {
    const id = url.pathname.split('/').pop();
    let body = '';
    req.on('data', d => body += d);
    req.on('end', () => {
      const update = JSON.parse(body);
      const tasks = readTasks();
      const idx = tasks.findIndex(t => t.id === id);
      if (idx === -1) { res.writeHead(404); res.end(); return; }
      tasks[idx] = { ...tasks[idx], ...update };
      writeTasks(tasks);
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify(tasks[idx]));
    });
    return;
  }

  // API: DELETE task
  if (req.method === 'DELETE' && url.pathname.startsWith('/api/tasks/')) {
    const id = url.pathname.split('/').pop();
    const tasks = readTasks().filter(t => t.id !== id);
    writeTasks(tasks);
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ ok: true }));
    return;
  }

  res.writeHead(404); res.end();
});

server.listen(PORT, '0.0.0.0', () => {
  console.log(`Mission Control running at http://0.0.0.0:${PORT} (accessible via local network & Tailscale)`);
});
