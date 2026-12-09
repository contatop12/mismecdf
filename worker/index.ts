/**
 * Worker do MISMECDF: só /api/* passa por aqui (run_worker_first). O resto é Static Assets.
 *   POST /api/contato  → valida o formulário e repassa para CONTACT_WEBHOOK_URL (n8n, Make...)
 */
import { telefoneBrasileiro, temLink } from './antispam';

export interface Env {
  ASSETS: Fetcher;
  LIMITER?: { limit(o: { key: string }): Promise<{ success: boolean }> };
  CONTACT_WEBHOOK_URL?: string;
  CONTACT_WEBHOOK_TOKEN?: string;
}

const json = (data: unknown, status = 200) =>
  new Response(JSON.stringify(data), { status, headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' } });

const clean = (v: unknown, max: number) => String(v ?? '').replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '').trim().slice(0, max);

const sameHost = (a: string, b: string) => {
  try {
    return new URL(a).host === new URL(b).host;
  } catch {
    return false; // Origin: null ou ilegível
  }
};

const UTM_KEYS = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content', 'gclid', 'fbclid', 'gbraid', 'wbraid'];
const cleanUtm = (v: unknown) => {
  const out: Record<string, string> = {};
  if (v && typeof v === 'object') for (const k of UTM_KEYS) { const x = (v as Record<string, unknown>)[k]; if (typeof x === 'string' && x.trim()) out[k] = clean(x, 200); }
  return out;
};

async function contato(req: Request, env: Env) {
  if (req.method !== 'POST') return json({ ok: false, error: 'method' }, 405);
  const origin = req.headers.get('Origin');
  if (origin && !sameHost(origin, req.url)) return json({ ok: false, error: 'origin' }, 403);

  const ip = req.headers.get('CF-Connecting-IP') ?? 'anon';
  if (env.LIMITER && !(await env.LIMITER.limit({ key: ip })).success) return json({ ok: false, error: 'rate' }, 429);

  let body: Record<string, unknown>;
  try {
    const type = req.headers.get('Content-Type') ?? '';
    body = type.includes('application/json') ? await req.json() : Object.fromEntries(await req.formData());
  } catch {
    return json({ ok: false, error: 'body' }, 400);
  }
  if (clean(body.site, 200)) return json({ ok: true }); // honeypot: robô preencheu o campo escondido

  const data = {
    nome: clean(body.nome, 120),
    telefone: clean(body.telefone, 20),
    email: clean(body.email, 160),
    assunto: clean(body.assunto, 80),
    mensagem: clean(body.mensagem, 2000),
    pagina: clean(body.pagina, 300),
    utm: cleanUtm(body.utm),
    landing: clean(body.landing, 300),
    referrer: clean(body.referrer, 300),
    enviadoEm: new Date().toISOString(),
    origem: 'site mismecdf.com.br',
  };
  if (data.nome.length < 2 || !telefoneBrasileiro(data.telefone)) return json({ ok: false, error: 'invalid' }, 422);
  if (data.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email)) return json({ ok: false, error: 'invalid' }, 422);

  // Link no que o visitante digita (nome, assunto, mensagem) é spam: descarta com o mesmo "ok" das outras armadilhas.
  // Não vale para e-mail, página, landing, referrer e utm, que podem ter URL de verdade.
  if (temLink([data.nome, data.assunto, data.mensagem].join(' '))) {
    console.warn(`contato: descartado, link no texto (${req.headers.get('CF-IPCountry') ?? '?'})`);
    return json({ ok: true });
  }

  // Sem webhook configurado: o navegador oferece o envio pelo WhatsApp com a mesma mensagem.
  if (!env.CONTACT_WEBHOOK_URL) return json({ ok: false, fallback: 'whatsapp' }, 503);

  try {
    const res = await fetch(env.CONTACT_WEBHOOK_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...(env.CONTACT_WEBHOOK_TOKEN ? { Authorization: `Bearer ${env.CONTACT_WEBHOOK_TOKEN}` } : {}) },
      body: JSON.stringify(data),
    });
    if (!res.ok) throw new Error(`webhook ${res.status}`);
    return json({ ok: true });
  } catch (e) {
    console.error('contato: falha ao repassar', (e as Error).message);
    return json({ ok: false, fallback: 'whatsapp' }, 502);
  }
}

export default {
  async fetch(req: Request, env: Env): Promise<Response> {
    const url = new URL(req.url);
    if (url.pathname === '/api/contato') return contato(req, env);
    if (url.pathname.startsWith('/api/')) return json({ ok: false, error: 'not_found' }, 404);
    return env.ASSETS.fetch(req);
  },
} satisfies ExportedHandler<Env>;
