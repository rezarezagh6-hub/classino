const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const multer = require('multer');
const path = require('path');
const fs = require('fs');

const app = express();
const server = http.createServer(app);
const io = new Server(server);
const PORT = process.env.PORT || 3000;
const CLASS_CODE = process.env.CLASS_CODE || 'CLASSINO';
const TEACHER_PASSWORD = process.env.TEACHER_PASSWORD || 'change-this-password';

const uploadDir = path.join(__dirname, 'uploads');
fs.mkdirSync(uploadDir, { recursive: true });
const upload = multer({ dest: uploadDir });

app.use(express.static(path.join(__dirname, 'public')));
app.use('/uploads', express.static(uploadDir));
app.get('/health', (_req, res) => res.json({ ok: true, app: 'Classino' }));

app.post('/api/upload', upload.single('file'), (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'No file uploaded' });
  res.json({ name: req.file.originalname, url: `/uploads/${req.file.filename}` });
});

let chatLocked = false;
io.on('connection', socket => {
  socket.on('join-class', ({ name, code, teacherPassword }) => {
    if (code !== CLASS_CODE) return socket.emit('join-error', 'کد کلاس اشتباه است.');
    const isTeacher = teacherPassword === TEACHER_PASSWORD;
    socket.data = { name: String(name || (isTeacher ? 'معلم' : 'دانش‌آموز')).slice(0, 60), isTeacher };
    socket.join('class');
    socket.emit('joined', { isTeacher, chatLocked });
    socket.to('class').emit('notice', `${socket.data.name} وارد کلاس شد.`);
  });

  socket.on('chat-message', message => {
    if (!socket.rooms.has('class') || chatLocked && !socket.data.isTeacher) return;
    const text = String(message || '').trim().slice(0, 1000);
    if (text) io.to('class').emit('chat-message', { name: socket.data.name, text });
  });

  socket.on('set-chat-lock', locked => {
    if (!socket.data.isTeacher) return;
    chatLocked = Boolean(locked);
    io.to('class').emit('chat-lock', chatLocked);
  });

  socket.on('board-stroke', stroke => {
    if (!socket.rooms.has('class') || !socket.data.isTeacher) return;
    socket.to('class').emit('board-stroke', stroke);
  });
});

server.listen(PORT, () => console.log(`Classino listening on ${PORT}`));
