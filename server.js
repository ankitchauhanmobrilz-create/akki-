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
app.use('/wp-demo', express.static(path.join(__dirname, 'wordpress-portfolio-section')));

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

async function sendContactEmail(entry, reqOrigin) {
  const smtpUser = process.env.SMTP_USER || TARGET_EMAIL;
  const smtpPass = process.env.SMTP_PASS;

  if (smtpPass) {
    const transporter = nodemailer.createTransport({
      service: 'gmail',
      auth: { user: smtpUser, pass: smtpPass }
    });

    await transporter.sendMail({
      from: `"Ankit Chauhan Portfolio" <${smtpUser}>`,
      to: TARGET_EMAIL,
      replyTo: entry.email,
      subject: `New Inquiry: ${entry.inquiryType} - ${entry.name}`,
      text: `Name : ${entry.name}\nI read every note personally : ${entry.inquiryType}\nEmail : ${entry.email}\nProject Brief : ${entry.brief}`,
      html: `
        <div style="font-family:Inter,Arial,sans-serif;max-width:540px;margin:0 auto;padding:24px;background:#0b0b0b;color:#f5f5f5;border:1px solid #24272a;border-radius:14px;">
          <h2 style="margin:0 0 18px;font-size:20px;color:#dab381;">New Portfolio Contact</h2>
          <table style="width:100%;border-collapse:collapse;font-size:14px;">
            <tr><td style="padding:8px 0;color:#a5a8ad;width:210px;">Name :</td><td style="padding:8px 0;color:#ffffff;font-weight:600;">${entry.name}</td></tr>
            <tr><td style="padding:8px 0;color:#a5a8ad;">I read every note personally :</td><td style="padding:8px 0;color:#dab381;font-weight:600;">${entry.inquiryType}</td></tr>
            <tr><td style="padding:8px 0;color:#a5a8ad;">Email :</td><td style="padding:8px 0;color:#ffffff;"><a href="mailto:${entry.email}" style="color:#dab381;text-decoration:none;">${entry.email}</a></td></tr>
          </table>
          <div style="margin-top:16px;padding:14px;background:#141414;border:1px solid #24272a;border-radius:10px;">
            <p style="margin:0 0 6px;font-size:12px;color:#a5a8ad;text-transform:uppercase;letter-spacing:0.08em;">Project Brief :</p>
            <p style="margin:0;font-size:14px;line-height:1.6;color:#f5f5f5;white-space:pre-wrap;">${entry.brief}</p>
          </div>
        </div>
      `
    });
    return { status: 'smtp', activated: true };
  }

  // Fallback via FormSubmit AJAX (20s timeout in background so email always completes)
  const origin = reqOrigin || `http://localhost:${PORT}`;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 20000);
  try {
    const response = await fetch(`https://formsubmit.co/ajax/${TARGET_EMAIL}`, {
      method: 'POST',
      signal: controller.signal,
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
        Origin: origin,
        Referer: `${origin}/contact`
      },
      body: JSON.stringify({
        'I read every note personally': entry.inquiryType,
        'Name': entry.name,
        'Email Address': entry.email,
        'Project Brief': entry.brief,
        _template: 'table',
        _subject: `New Inquiry (${entry.inquiryType}) from ${entry.name}`
      })
    });

    const result = await response.json().catch(() => ({}));
    const isSuccess = result.success === true || result.success === 'true';
    if (!isSuccess && String(result.message || '').toLowerCase().includes('activation')) {
      return { status: 'needs_activation', activated: false, detail: result.message };
    }
    if (!response.ok || !isSuccess) {
      throw new Error(result.message || `Email relay returned ${response.status}`);
    }
    return { status: 'formsubmit', activated: true };
  } finally {
    clearTimeout(timer);
  }
}

// Clean SEO page routes
app.get('/', (_req, res) => res.sendFile(path.join(__dirname, 'public', 'index.html')));
app.get('/about', (_req, res) => res.sendFile(path.join(__dirname, 'public', 'about.html')));
app.get('/experience', (_req, res) => res.sendFile(path.join(__dirname, 'public', 'experience.html')));
app.get('/projects', (_req, res) => res.sendFile(path.join(__dirname, 'public', 'projects.html')));
app.get('/contact', (_req, res) => res.sendFile(path.join(__dirname, 'public', 'contact.html')));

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

  // Send email in background so the form responds in < 1 second without aborting email delivery
  sendContactEmail(entry, req.headers.origin)
    .then((delivery) => {
      if (delivery.status === 'needs_activation') {
        console.info(`FormSubmit activation pending for ${TARGET_EMAIL}. Click 'Activate Form' in ${TARGET_EMAIL} or set SMTP_PASS in .env.`);
      } else {
        console.info(`Contact email delivered via ${delivery.status} to ${TARGET_EMAIL}`);
      }
    })
    .catch((err) => {
      console.warn('Email delivery warning (saved locally to data/messages.json):', err.message);
    });

  return res.status(201).json({
    success: true,
    message: 'Thank you! Your message has been received. I will contact you within 24 hours.',
    id: entry.id
  });
});

app.get('*', (_req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.listen(PORT, () => {
  console.log(`Ankit Chauhan Portfolio running at http://localhost:${PORT}`);
});
