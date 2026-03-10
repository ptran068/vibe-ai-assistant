import 'dotenv/config';
import express from 'express';
import { createServer as createViteServer } from 'vite';
import { GoogleGenAI } from '@google/genai';
import Database from 'better-sqlite3';
import { v4 as uuidv4 } from 'uuid';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const app = express();
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ limit: '50mb', extended: true }));

const PORT = 3009;

// Initialize Database
const db = new Database('chat.db');

// Create tables
db.exec(`
  CREATE TABLE IF NOT EXISTS conversations (
    id TEXT PRIMARY KEY,
    title TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS messages (
    id TEXT PRIMARY KEY,
    conversation_id TEXT,
    role TEXT,
    content TEXT,
    image_data TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY(conversation_id) REFERENCES conversations(id) ON DELETE CASCADE
  );
`);

// Add image_data column if it doesn't exist (for existing databases)
try {
  db.prepare('ALTER TABLE messages ADD COLUMN image_data TEXT').run();
} catch (e) {
  // Column already exists
}

// API Routes

// Get all conversations
app.get('/api/conversations', (req, res) => {
  const stmt = db.prepare('SELECT * FROM conversations ORDER BY updated_at DESC');
  const conversations = stmt.all();
  res.json(conversations);
});

// Create a new conversation
app.post('/api/conversations', (req, res) => {
  const { title } = req.body;
  const id = uuidv4();
  const stmt = db.prepare('INSERT INTO conversations (id, title) VALUES (?, ?)');
  stmt.run(id, title || 'New Conversation');
  
  const newConv = db.prepare('SELECT * FROM conversations WHERE id = ?').get(id);
  res.json(newConv);
});

// Get messages for a conversation
app.get('/api/conversations/:id/messages', (req, res) => {
  const { id } = req.params;
  const stmt = db.prepare('SELECT * FROM messages WHERE conversation_id = ? ORDER BY created_at ASC');
  const messages = stmt.all(id);
  res.json(messages);
});

// Delete a conversation
app.delete('/api/conversations/:id', (req, res) => {
  const { id } = req.params;
  const stmt = db.prepare('DELETE FROM conversations WHERE id = ?');
  stmt.run(id);
  res.json({ success: true });
});

// Add a message to a conversation
app.post('/api/conversations/:id/messages', (req, res) => {
  const { id } = req.params;
  const { role, content, image_data } = req.body;
  
  if (!role || content === undefined) {
    return res.status(400).json({ error: 'role and content are required' });
  }

  const messageId = uuidv4();
  db.prepare('INSERT INTO messages (id, conversation_id, role, content, image_data) VALUES (?, ?, ?, ?, ?)')
    .run(messageId, id, role, content, image_data || null);
    
  // Update conversation updated_at
  db.prepare('UPDATE conversations SET updated_at = CURRENT_TIMESTAMP WHERE id = ?')
    .run(id);

  const newMessage = db.prepare('SELECT * FROM messages WHERE id = ?').get(messageId);
  res.json(newMessage);
});

// Chat endpoint with streaming (DEPRECATED - moving to frontend)
// Removed to prevent accidental usage.

async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(path.join(__dirname, 'dist')));
    app.get('*', (req, res) => {
      res.sendFile(path.join(__dirname, 'dist', 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
