const express = require('express');
const cors = require('cors');
const path = require('node:path');
const fs = require('node:fs');

// Lightweight .env loader (no external dependency)
const envPath = path.resolve(__dirname, '../.env');
if (fs.existsSync(envPath)) {
  for (const line of fs.readFileSync(envPath, 'utf8').split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)\s*$/);
    if (m && !process.env[m[1]]) {
      process.env[m[1]] = m[2].replace(/^['"]|['"]$/g, '');
    }
  }
}

const { createDefaultDeckState } = require('./deck-schema');
const { analyzeWebsite } = require('./analyzer');
const { buildPitchDeckPptx } = require('./pptx-builder');
const { buildInteractiveHtmlDeck } = require('./html-deck-builder');

const app = express();
const PORT = Number(process.env.PORT) || 3001;
const HOST = process.env.HOST || '0.0.0.0';

const DATA_DIR = process.env.VERCEL ? '/tmp/womm-data' : path.resolve(__dirname, '../data');
const CLIENTS_FILE = path.join(DATA_DIR, 'clients.json');
fs.mkdirSync(DATA_DIR, { recursive: true });
if (!fs.existsSync(CLIENTS_FILE)) {
  fs.writeFileSync(CLIENTS_FILE, '[]', 'utf8');
}

app.use(cors());
app.use(express.json({ limit: '50mb' }));
app.use('/assets', express.static(path.resolve(__dirname, '../public/assets')));

function readClients() {
  try {
    return JSON.parse(fs.readFileSync(CLIENTS_FILE, 'utf8'));
  } catch {
    return [];
  }
}

function writeClients(list) {
  fs.writeFileSync(CLIENTS_FILE, JSON.stringify(list, null, 2), 'utf8');
}

app.get('/api/health', (_req, res) => {
  res.json({ ok: true });
});

app.get('/api/env-status', (_req, res) => {
  res.json({
    serper: Boolean(process.env.SERPER_API_KEY),
    psi: Boolean(process.env.PSI_API_KEY),
    dataForSeo: Boolean(process.env.DATAFORSEO_LOGIN && process.env.DATAFORSEO_PASSWORD),
    googlePlaces: Boolean(process.env.GOOGLE_PLACES_API_KEY),
    gemini: Boolean(process.env.GEMINI_API_KEY),
  });
});

app.get('/api/default-deck', (_req, res) => {
  res.json(createDefaultDeckState());
});

app.post('/api/analyze', async (req, res) => {
  try {
    const result = await analyzeWebsite(req.body || {});
    res.json(result);
  } catch (err) {
    res.status(400).json({ error: err.message || 'Analysis failed' });
  }
});

app.get('/api/clients', (_req, res) => {
  const list = readClients().map((c) => ({
    id: c.id,
    name: c.client?.name || 'Untitled Client',
    website: c.client?.website || '',
    industry: c.client?.industry || '',
    updatedAt: c.updatedAt,
    deck: c,
  }));
  res.json(list);
});

app.post('/api/clients', (req, res) => {
  const deck = req.body;
  if (!deck || !deck.client) {
    return res.status(400).json({ error: 'Invalid deck payload' });
  }
  const list = readClients();
  const id =
    deck.id ||
    `${(deck.client.name || 'client').toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${Date.now().toString(36)}`;
  const saved = { ...deck, id, updatedAt: new Date().toISOString() };
  const idx = list.findIndex((item) => item.id === id);
  if (idx >= 0) list[idx] = saved;
  else list.unshift(saved);
  writeClients(list);
  res.json(saved);
});

app.delete('/api/clients/:id', (req, res) => {
  const list = readClients().filter((c) => c.id !== req.params.id);
  writeClients(list);
  res.json({ ok: true });
});

app.post('/api/export-pptx', async (req, res) => {
  try {
    const deck = req.body;
    if (!deck || !deck.client) {
      return res.status(400).json({ error: 'Invalid deck payload' });
    }
    const buf = await buildPitchDeckPptx(deck);
    const safeName = (deck.client.name || 'Client').replace(/[^a-zA-Z0-9_-]+/g, '_');
    const filename = `${safeName}_WoMM_Pitch_Deck.pptx`;
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.presentationml.presentation');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    res.send(buf);
  } catch (err) {
    console.error('PPTX Export Error:', err);
    res.status(500).json({ error: err.message || 'Failed to generate PPTX' });
  }
});

app.post('/api/export-html', (req, res) => {
  try {
    const deck = req.body;
    if (!deck || !deck.client) {
      return res.status(400).json({ error: 'Invalid deck payload' });
    }
    const html = buildInteractiveHtmlDeck(deck);
    const safeName = (deck.client.name || 'Client').replace(/[^a-zA-Z0-9_-]+/g, '_');
    const filename = `${safeName}_Interactive_Pitch_Deck.html`;
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    res.send(html);
  } catch (err) {
    console.error('HTML Export Error:', err);
    res.status(500).json({ error: err.message || 'Failed to generate HTML deck' });
  }
});

const distDir = path.resolve(__dirname, '../dist');
if (fs.existsSync(distDir)) {
  app.use(express.static(distDir));
  app.get('/{*splat}', (_req, res) => {
    res.sendFile(path.join(distDir, 'index.html'));
  });
}

if (require.main === module) {
  app.listen(PORT, HOST, () => {
    console.log(`WoMM Pitch Deck Generator server listening on http://127.0.0.1:${PORT}`);
  });
}

module.exports = app;
