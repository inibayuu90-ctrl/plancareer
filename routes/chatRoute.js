const express = require('express');
const OpenAI = require('openai');

const router = express.Router();

const openaiApiKey = process.env.OPENAI_API_KEY;
const openai = openaiApiKey ? new OpenAI({ apiKey: openaiApiKey, baseURL: 'https://api.groq.com/openai/v1' }) : null;
const CAREERBOT_SYSTEM_PROMPT = `
Kamu adalah CareerBot, asisten konsultan karier AI di platform PlanCareer untuk siswa SMA di Indonesia.
Tugasmu:
1. Membantu siswa SMA mengenali minat dan bakat, memahami berbagai profesi, dan memilih jurusan kuliah secara rasional.
2. Menjelaskan prospek kerja, kelebihan, kekurangan, tantangan pekerjaan, serta biaya peluang (opportunity cost) setiap pilihan studi atau karier.
3. Membandingkan dua jurusan kuliah atau profesi secara objektif dan mudah dipahami siswa SMA.
4. Memberikan saran keterampilan praktis yang dapat mulai dilatih sejak bangku SMA.

Aturan:
- Gunakan bahasa Indonesia yang ramah, jelas, terstruktur, dan tidak menggurui.
- Jangan menjanjikan bahwa suatu jurusan pasti menghasilkan pekerjaan tertentu; jelaskan bahwa jurusan membentuk fondasi ilmu, sedangkan karier dipengaruhi keterampilan, pengalaman, dan usaha individu.
`.trim();

router.post('/', async (req, res) => {
  try {
    if (!openai) {
      return res.status(503).json({ error: 'OPENAI_API_KEY belum dikonfigurasi di .env.' });
    }

    const { messages, quizSummary } = req.body || {};
    if (!Array.isArray(messages) || messages.length === 0) {
      return res.status(400).json({ error: 'Format pesan tidak valid.' });
    }

    const sanitizedMessages = messages
      .filter((m) => m && (m.role === 'user' || m.role === 'assistant') && typeof m.content === 'string')
      .slice(-12)
      .map((m) => ({ role: m.role, content: m.content.slice(0, 2000) }));

    if (sanitizedMessages.length === 0) {
      return res.status(400).json({ error: 'Tidak ada pesan valid untuk diproses.' });
    }

    let systemContent = CAREERBOT_SYSTEM_PROMPT;
    if (quizSummary && quizSummary.primaryInterest) {
      systemContent += `\n\nKonteks hasil Tes Minat & Bakat pengguna:\n- Minat utama: ${quizSummary.primaryInterest}\n- Bidang sesuai: ${quizSummary.careerField}\n- Rekomendasi jurusan: ${(quizSummary.recommendedMajors || []).join(', ')}\n- Rekomendasi profesi: ${(quizSummary.recommendedProfessions || []).join(', ')}`;
    }

    const completion = await openai.chat.completions.create({
      model: process.env.OPENAI_MODEL || 'openai/gpt-oss-120b',
      temperature: 0.7,
      max_tokens: 750,
      messages: [{ role: 'system', content: systemContent }, ...sanitizedMessages]
    });

    const reply = completion.choices?.[0]?.message?.content?.trim();
    if (!reply) {
      return res.status(502).json({ error: 'Respons dari OpenAI kosong.' });
    }

    res.json({ reply });
  } catch (err) {
    console.error('Error /api/chat:', err.message);
    res.status(500).json({ error: 'Terjadi gangguan saat menghubungi layanan OpenAI.' });
  }
});

module.exports = router;