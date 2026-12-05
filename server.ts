import 'dotenv/config';
import express, { type Request, type Response } from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { createClient } from '@supabase/supabase-js';

const DEFAULT_SUPABASE_URL = 'https://geifpwbcpcxnczrzfxgq.supabase.co/rest/v1/';
const DEFAULT_SUPABASE_ANON_KEY = 'sb_publishable_mK1QKAAgGl1o6akYsJ3D9A_2hrDMA1q';
const app = express();
const port = Number(process.env.PORT) || 3000;
const isProduction = process.env.NODE_ENV === 'production';

app.use(express.json({ limit: '1mb' }));

function getPublicSupabaseConfig() {
  const supabaseUrl = (
    process.env.VITE_SUPABASE_URL ||
    process.env.SUPABASE_URL ||
    DEFAULT_SUPABASE_URL
  ).trim();
  const supabaseAnonKey = (
    process.env.VITE_SUPABASE_ANON_KEY ||
    process.env.SUPABASE_ANON_KEY ||
    DEFAULT_SUPABASE_ANON_KEY
  ).trim();
  return { supabaseUrl, supabaseAnonKey };
}

app.get('/api/health', (_req: Request, res: Response) => {
  res.json({ ok: true, service: 'vitalis-health' });
});

// Exposes only public Supabase URL & publishable/anon key so Render Web Services
// configured with SUPABASE_URL / SUPABASE_ANON_KEY (without VITE_ prefix) work at runtime.
app.get('/api/config', (_req: Request, res: Response) => {
  const { supabaseUrl, supabaseAnonKey } = getPublicSupabaseConfig();
  res.json({ supabaseUrl, supabaseAnonKey });
});

app.get('/api/supabase-status', async (_req: Request, res: Response) => {
  const { supabaseUrl, supabaseAnonKey } = getPublicSupabaseConfig();
  if (!supabaseUrl || !supabaseAnonKey) {
    res.status(503).json({ connected: false, reason: 'Supabase configuration missing' });
    return;
  }
  try {
    const client = createClient(supabaseUrl, supabaseAnonKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
    const { error } = await client.from('patients').select('pid').limit(1);
    if (error) {
      res.json({ connected: true, schemaReady: false, reason: error.message });
      return;
    }
    res.json({ connected: true, schemaReady: true });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unable to reach Supabase';
    res.status(502).json({ connected: false, reason: message });
  }
});

async function startServer() {
  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.use((req: Request, res: Response, next) => {
      if (req.path.startsWith('/api/')) {
        next();
        return;
      }
      const indexFile = path.join(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
        return;
      }
      res.status(404).send('Build output not found. Run npm run build first.');
    });
  }

  app.listen(port, '0.0.0.0', () => {
    console.log(`Vitalis Health server listening on http://0.0.0.0:${port}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
