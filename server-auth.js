require('dotenv').config();
const express = require('express');
const bodyParser = require('body-parser');
const cors = require('cors');
const jwt = require('jsonwebtoken');
const bcryptjs = require('bcryptjs');
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3131;
const JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key-change-in-prod';
const DATA_FILE = path.join(__dirname, 'tasks.json');

app.use(bodyParser.json());
app.use(cors());
app.use(express.static(__dirname));

// Serve index-auth.html como padrão
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'index-auth.html'));
});

// Users with passwords from .env
const users = {
  'gabriel': process.env.GABRIEL_PASSWORD || '1234',
  'claudio': process.env.CLAUDIO_PASSWORD || '1234'
};

function readTasks() {
  try { return JSON.parse(fs.readFileSync(DATA_FILE, 'utf8')); }
  catch { return []; }
}

function writeTasks(tasks) {
  fs.writeFileSync(DATA_FILE, JSON.stringify(tasks, null, 2));
}

// Middleware: Verify JWT
function authMiddleware(req, res, next) {
  const token = req.headers.authorization?.split(' ')[1];
  if (!token) return res.status(401).json({ error: 'No token' });
  
  try {
    req.user = jwt.verify(token, JWT_SECRET);
    next();
  } catch (e) {
    res.status(401).json({ error: 'Invalid token' });
  }
}

// Login
app.post('/api/login', (req, res) => {
  const { username, password } = req.body;
  if (!users[username] || users[username] !== password) {
    return res.status(401).json({ error: 'Invalid credentials' });
  }
  
  const token = jwt.sign({ username }, JWT_SECRET, { expiresIn: '30d' });
  res.json({ token });
});

// Get all tasks (protected)
app.get('/api/tasks', authMiddleware, (req, res) => {
  res.json(readTasks());
});

// Create task
app.post('/api/tasks', authMiddleware, (req, res) => {
  const tasks = readTasks();
  const newTask = {
    id: Math.random().toString(36).substring(7),
    ...req.body,
    created: new Date().toISOString()
  };
  tasks.push(newTask);
  writeTasks(tasks);
  res.json(newTask);
});

// Update task
app.put('/api/tasks/:id', authMiddleware, (req, res) => {
  const tasks = readTasks();
  const idx = tasks.findIndex(t => t.id === req.params.id);
  if (idx === -1) return res.status(404).json({ error: 'Not found' });
  
  tasks[idx] = { ...tasks[idx], ...req.body };
  writeTasks(tasks);
  res.json(tasks[idx]);
});

// Delete task
app.delete('/api/tasks/:id', authMiddleware, (req, res) => {
  const tasks = readTasks().filter(t => t.id !== req.params.id);
  writeTasks(tasks);
  res.json({ ok: true });
});

app.listen(PORT, '0.0.0.0', () => {
  console.log(`Mission Control (with auth) running at http://0.0.0.0:${PORT}`);
});
