require('dotenv').config();
const path = require('path');
const express = require('express');
const cors = require('cors');
const chatRoute = require('./routes/chatRoute');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json({ limit: '1mb' }));
app.use(express.static(path.join(__dirname, 'public')));

app.use('/api/chat', chatRoute);

app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.listen(PORT, () => {
  console.log(`PlanCareer berjalan di http://localhost:${PORT}`);
});