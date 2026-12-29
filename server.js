require('dotenv').config();
const express = require('express');
const fs = require('fs');
const path = require('path');
const nodemailer = require('nodemailer');

const app = express();
const PORT = process.env.PORT || 3000;
const TARGET_EMAIL = 'ankitkrajput46@gmail.com';

const DATA_DIR = path.join(__dirname, 'data');
const PROJECTS_FILE = path.join(DATA_DIR, 'projects.json');
const MESSAGES_FILE = path.join(DATA_DIR, 'messages.json');

app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

function readJsonFile(filePath, fallback) {
  try {
    if (!fs.existsSync(filePath)) return fallback;
    const raw = fs.readFileSync(filePath, 'utf8');
    return JSON.parse(raw);
  } catch (err) {
    console.error(`Failed to read ${filePath}:`, err.message);
    return fallback;
  }
}

async function sendContactEmail(entry) {
  const smtpUser = process.env.SMTP_USER || TARGET_EMAIL;
  const smtpPass = process.env.SMTP_PASS;

  if (smtpPass) {
    const transporter = nodemailer.createTransport({
      service: 'gmail',
      auth: { user: smtpUser, pass: smtpPass }
    });

    await transporter.sendMail({
      from: `"Portfolio Contact" <${smtpUser}>`,
      to: TARGET_EMAIL,
      replyTo: entry.email,
      subject: `[Portfolio Inquiry] ${entry.inquiryType} from ${entry.name}`,
      text: `Name: ${entry.name}\nEmail: ${entry.email}\nType: ${entry.inquiryType}\n\nBrief:\n${entry.brief}\n\nSent at: ${entry.receivedAt}`,
      html: `
        <div style="font-family:sans-serif;max-width:560px;padding:20px;border:1px solid #e5e5e5;border-radius:12px;">
          <h2 style="margin:0 0 12px;color:#0c0d10;">New Portfolio Brief</h2>
          <p><strong>Name:</strong> ${entry.name}</p>
          <p><strong>Email:</strong> ${entry.email}</p>
          <p><strong>Inquiry Type:</strong> ${entry.inquiryType}</p>
          <p><strong>Brief:</strong></p>
          <p style="background:#f7f5f1;padding:12px;border-radius:8px;white-space:pre-wrap;">${entry.brief}</p>
        </div>
      `
    });
    return 'smtp';
  }

  // Fallback via FormSubmit AJAX so submissions forward to ankitkrajput46@gmail.com
  const response = await fetch(`https://formsubmit.co/ajax/${TARGET_EMAIL}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify({
      name: entry.name,
      email: entry.email,
      _subject: `[Portfolio Inquiry] ${entry.inquiryType} from ${entry.name}`,
      inquiryType: entry.inquiryType,
      message: entry.brief
    })
  });

  if (!response.ok) {
    throw new Error(`Email relay returned ${response.status}`);
  }
  return 'formsubmit';
}

app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', owner: 'Ankit Chauhan', email: TARGET_EMAIL, timestamp: new Date().toISOString() });
});

app.get('/api/projects', (_req, res) => {
  const data = readJsonFile(PROJECTS_FILE, { featured: [], archive: [] });
  res.json(data);
});

app.post('/api/contact', async (req, res) => {
  const { name, email, inquiryType, brief } = req.body || {};

  if (!name || !name.trim() || !email || !email.trim() || !brief || !brief.trim()) {
    return res.status(400).json({
      success: false,
      message: 'Please fill in your name, email address, and project brief.'
    });
  }

  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(email.trim())) {
    return res.status(400).json({
      success: false,
      message: 'Please enter a valid email address.'
    });
  }

  if (brief.trim().length > 500) {
    return res.status(400).json({
      success: false,
      message: 'Project brief must be 500 characters or fewer.'
    });
  }

  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }

  const messages = readJsonFile(MESSAGES_FILE, []);
  const entry = {
    id: Date.now().toString(36),
    name: name.trim(),
    email: email.trim(),
    inquiryType: (inquiryType || 'General Inquiry').trim(),
    brief: brief.trim(),
    targetEmail: TARGET_EMAIL,
    receivedAt: new Date().toISOString()
  };

  messages.unshift(entry);
  fs.writeFileSync(MESSAGES_FILE, JSON.stringify(messages, null, 2), 'utf8');

  let delivery = 'saved';
  try {
    delivery = await sendContactEmail(entry);
  } catch (err) {
    console.warn('Email delivery warning (saved locally to data/messages.json):', err.message);
  }

  return res.status(201).json({
    success: true,
    delivery,
    message: `Thanks! Your brief has been sent to ${TARGET_EMAIL}. Ankit will reply within 24 hours.`,
    id: entry.id
  });
});

app.get('*', (_req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.listen(PORT, () => {
  console.log(`Ankit Chauhan Portfolio running at http://localhost:${PORT}`);
});
