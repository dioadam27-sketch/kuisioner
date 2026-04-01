import express from 'express';
import { createServer as createViteServer } from 'vite';
import Database from 'better-sqlite3';
import path from 'path';
import fs from 'fs';

const db = new Database('database.sqlite');

// Initialize database
db.exec(`
  CREATE TABLE IF NOT EXISTS config (
    id INTEGER PRIMARY KEY CHECK (id = 1),
    formId TEXT,
    title TEXT,
    description TEXT
  );

  CREATE TABLE IF NOT EXISTS questions (
    id TEXT PRIMARY KEY,
    type TEXT,
    label TEXT,
    description TEXT,
    options TEXT,
    required INTEGER,
    googleEntryId TEXT,
    sort_order INTEGER
  );
`);

// Seed initial data if empty
const configCount = db.prepare('SELECT COUNT(*) as count FROM config').get() as { count: number };
if (configCount.count === 0) {
  db.prepare('INSERT INTO config (id, formId, title, description) VALUES (1, ?, ?, ?)')
    .run('1FAIpQLSdYcZ0aHMaT_By_8qOlPWjbaelXXnuriUHRPh2mrTBUqjcjIg', 'Kuisioner Mahasiswa', 'Silakan isi kuesioner ini untuk membantu kami dalam pengumpulan data mahasiswa.');
  
  const initialQuestions = [
    { id: 'name', type: 'text', label: 'Nama Lengkap', required: 1, googleEntryId: 'entry.1234567890', sort_order: 0 },
    { id: 'nim', type: 'text', label: 'Nomor Induk Mahasiswa (NIM)', required: 1, googleEntryId: 'entry.0987654321', sort_order: 1 },
    { id: 'satisfaction', type: 'scale', label: 'Seberapa puas Anda dengan fasilitas kampus?', description: '1 (Sangat Tidak Puas) - 5 (Sangat Puas)', required: 1, googleEntryId: 'entry.111222333', sort_order: 2 },
    { id: 'major', type: 'radio', label: 'Fakultas', options: JSON.stringify(['Teknik', 'Ekonomi', 'Hukum', 'Kedokteran', 'MIPA', 'Lainnya']), required: 1, googleEntryId: 'entry.444555666', sort_order: 3 },
    { id: 'feedback', type: 'text', label: 'Saran dan Kritik', description: 'Apa yang bisa kami tingkatkan?', required: 0, googleEntryId: 'entry.777888999', sort_order: 4 }
  ];

  const insertQ = db.prepare('INSERT INTO questions (id, type, label, description, options, required, googleEntryId, sort_order) VALUES (?, ?, ?, ?, ?, ?, ?, ?)');
  initialQuestions.forEach(q => {
    insertQ.run(q.id, q.type, q.label, q.description || null, q.options || null, q.required, q.googleEntryId, q.sort_order);
  });
}

async function startServer() {
  const app = express();
  app.use(express.json());

  // API Routes
  app.get('/api/config', (req, res) => {
    const config = db.prepare('SELECT * FROM config WHERE id = 1').get();
    const questions = db.prepare('SELECT * FROM questions ORDER BY sort_order ASC').all().map((q: any) => ({
      ...q,
      required: !!q.required,
      options: q.options ? JSON.parse(q.options) : undefined
    }));
    res.json({ ...config, questions });
  });

  app.post('/api/config', (req, res) => {
    const { formId, title, description, questions } = req.body;
    
    // Update main config
    db.prepare('UPDATE config SET formId = ?, title = ?, description = ? WHERE id = 1')
      .run(formId, title, description);

    // Update questions (Sync approach: delete all and re-insert for simplicity in this demo)
    db.transaction(() => {
      db.prepare('DELETE FROM questions').run();
      const insertQ = db.prepare('INSERT INTO questions (id, type, label, description, options, required, googleEntryId, sort_order) VALUES (?, ?, ?, ?, ?, ?, ?, ?)');
      questions.forEach((q: any, idx: number) => {
        insertQ.run(
          q.id, 
          q.type, 
          q.label, 
          q.description || null, 
          q.options ? JSON.stringify(q.options) : null, 
          q.required ? 1 : 0, 
          q.googleEntryId, 
          idx
        );
      });
    })();

    res.json({ success: true });
  });

  // Vite integration
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static('dist'));
    app.get('*', (req, res) => {
      res.sendFile(path.resolve('dist/index.html'));
    });
  }

  const PORT = 3000;
  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running at http://localhost:${PORT}`);
  });
}

startServer();
