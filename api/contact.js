const {createHmac, randomBytes} = require('node:crypto');

// The old public web-app URL is not a credential. Move it to APPS_SCRIPT_URL
// when deploying the authenticated Apps Script described in docs/formulaire.md.
const LEGACY_ENDPOINT = 'https://script.google.com/macros/s/AKfycbwSdlaoPNUjJy-9UMhTv8Cl19_hOUciCSbFvG9UZVupCWY5S44GF64upeUFmIgphSrY/exec';
const LIMIT = 5;
const WINDOW = 10 * 60 * 1000;
const LIMITS = {name:100, email:200, phone:40, venue:150, city:100, type:40, venueLabel:60, product:16, message:1840, website:200};
const TYPES = new Set(['Bar', 'Club / Discothèque', 'Lieu événementiel', 'Autre lieu']);
const LABELS = {
  Bar: ['Bar'],
  'Club / Discothèque': ['Club / Discothèque'],
  'Lieu événementiel': ['Lieu événementiel'],
  'Autre lieu': ['Autre lieu', 'Restaurant festif', 'Hôtel / lieu de séjour', 'Restaurant']
};

function validate(body) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) return null;
  const data = {};
  for (const [field, max] of Object.entries(LIMITS)) {
    if (body[field] !== undefined && typeof body[field] !== 'string') return null;
    const raw = body[field] || '';
    if (raw.length > max || /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/.test(raw)) return null;
    data[field] = raw.trim();
  }
  if (Object.keys(body).some(key => !Object.hasOwn(LIMITS,key))) return null;
  if (['name','email','venue','city'].some(key => !data[key] || /[\r\n]/.test(data[key]))) return null;
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email)) return null;
  if (data.phone && (!/^\+?[\d\s().-]+$/.test(data.phone) || !/^\d{7,15}$/.test(data.phone.replace(/\D/g,'')))) return null;
  if (!['NIGHTKUB','POWERKUB'].includes(data.product) || !TYPES.has(data.type) || !LABELS[data.type].includes(data.venueLabel)) return null;
  if (data.website) return null;
  return data;
}

// Prevent values from becoming spreadsheet formulas, including after CSV export.
function sheetText(value) { return /^[=+@-]/.test(value.trimStart()) ? `'${value}` : value; }
function upstreamPayload(data) {
  const message = [`Univers : ${data.product}`, `Type de lieu : ${data.venueLabel}`, data.phone ? `Téléphone : ${data.phone}` : '', data.message].filter(Boolean).join('\n\n');
  return Object.fromEntries(Object.entries({name:data.name,email:data.email,venue:data.venue,city:data.city,type:data.type,message}).map(([key,value]) => [key,sheetText(value)]));
}

function createHandler({fetchImpl = fetch, now = Date.now, endpoint, secret} = {}) {
  // Best-effort per-instance limiter. Vercel Firewall must supply the global limit.
  // IPs are HMACed with a per-process random salt, never logged or sent to Google.
  const salt = randomBytes(32);
  const buckets = new Map();
  return async function handler(req, res) {
    res.setHeader('Cache-Control','no-store');
    res.setHeader('Content-Type','application/json; charset=utf-8');
    res.setHeader('X-Content-Type-Options','nosniff');
    const reply = (code, message, ok = false) => res.status(code).json({ok, ...(message ? {message} : {})});
    if (req.method !== 'POST') { res.setHeader('Allow','POST'); return reply(405,'Méthode non autorisée.'); }
    const origins = new Set(['https://kubikgroup.fr','https://www.kubikgroup.fr']);
    if (process.env.VERCEL_URL) origins.add(`https://${process.env.VERCEL_URL}`);
    if (process.env.NODE_ENV !== 'production' && !process.env.VERCEL) origins.add('http://127.0.0.1:4175');
    if (!origins.has(req.headers.origin)) return reply(403,'Origine non autorisée.');
    if (!(req.headers['content-type'] || '').toLowerCase().startsWith('application/json')) return reply(415,'Format de demande invalide.');
    if (Number(req.headers['content-length'] || 0) > 16000) return reply(413,'Votre demande est trop longue.');
    const time = now();
    for (const [key, bucket] of buckets) if (bucket.expires <= time) buckets.delete(key);
    const ip = req.headers['x-vercel-forwarded-for'] || req.headers['x-forwarded-for'] || req.socket?.remoteAddress || 'unknown';
    const key = createHmac('sha256',salt).update(String(ip)).digest('hex');
    let bucket = buckets.get(key);
    if (!bucket) {
      if (buckets.size >= 10000) { res.setHeader('Retry-After','600'); return reply(429,'Merci de réessayer dans quelques minutes.'); }
      bucket = {count:0,expires:time+WINDOW}; buckets.set(key,bucket);
    }
    if (++bucket.count > LIMIT) { res.setHeader('Retry-After',String(Math.ceil((bucket.expires-time)/1000))); return reply(429,'Trop de tentatives. Réessayez dans dix minutes ou contactez-nous directement.'); }
    let data;
    try {
      const body = req.body;
      if (Buffer.byteLength(JSON.stringify(body) || '') > 16000) return reply(413,'Votre demande est trop longue.');
      data = validate(body);
    } catch { return reply(400,'La demande n’est pas lisible.'); }
    if (!data) return reply(400,'Vérifiez les champs obligatoires, votre e-mail et votre téléphone.');
    const url = endpoint || process.env.APPS_SCRIPT_URL || LEGACY_ENDPOINT;
    if (!/^https:\/\/script\.google\.com\/macros\/s\/[\w-]+\/exec$/.test(url)) return reply(503,'Le formulaire est temporairement indisponible. Contactez-nous par e-mail ou téléphone.');
    const payload = upstreamPayload(data);
    const token = secret || process.env.CONTACT_SHARED_SECRET;
    if (token) payload.authToken = token;
    try {
      const upstream = await fetchImpl(url,{method:'POST',body:new URLSearchParams(payload),redirect:'follow',signal:AbortSignal.timeout(20000)});
      if (!upstream.ok || (await upstream.json()).ok !== true) throw new Error('Unconfirmed');
      return reply(200,null,true);
    } catch {
      // Do not log request data, credentials or upstream response bodies.
      // Do not retry: the spreadsheet write may have succeeded before a timeout.
      return reply(502,'Enregistrement non confirmé. Contactez-nous avant un nouvel envoi pour éviter un doublon.');
    }
  };
}

module.exports = createHandler();
module.exports.createHandler = createHandler;
module.exports.validate = validate;
module.exports.upstreamPayload = upstreamPayload;
