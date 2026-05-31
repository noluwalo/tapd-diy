// server.js — Express server for Railway
// Serves the static frontend from /public and handles POST /api/checkout
// by creating a Stripe Checkout Session.

import express from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createCheckoutSession } from './api/checkout.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const app = express();
const PORT = process.env.PORT || 3000;

// ----- Hardening -----
app.disable('x-powered-by');
app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Permissions-Policy', 'geolocation=(), microphone=(), camera=()');
  next();
});

// ----- JSON body parsing for the API -----
app.use(express.json({ limit: '64kb' }));

// ----- Static frontend -----
app.use(express.static(path.join(__dirname, 'public'), {
  extensions: ['html'],
  maxAge: '1h',
}));

// ----- API: create Stripe Checkout Session -----
app.post('/api/checkout', async (req, res) => {
  try {
    const origin = req.headers.origin || `${req.protocol}://${req.get('host')}`;
    const session = await createCheckoutSession({
      items: req.body?.items,
      origin,
    });
    res.json({ id: session.id, url: session.url });
  } catch (err) {
    console.error('[checkout] failed:', err.message);
    res.status(err.status || 500).json({ error: err.message || 'Server error' });
  }
});

// ----- Health check (Railway pings this) -----
app.get('/healthz', (_req, res) => res.json({ ok: true }));

// ----- Fallback: any unmatched GET returns index.html (SPA-friendly) -----
app.get('*', (_req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.listen(PORT, () => {
  console.log(`tapd.diy listening on :${PORT}`);
  if (!process.env.STRIPE_SECRET_KEY) {
    console.warn('⚠️  STRIPE_SECRET_KEY is not set — /api/checkout will fail until you add it.');
  }
});
