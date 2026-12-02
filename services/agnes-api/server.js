"use strict";

const http = require("node:http");
const crypto = require("node:crypto");

const DEFAULT_MODEL = "nvidia/nemotron-3-nano-omni-30b-a3b-reasoning";
const NVIDIA_URL = "https://integrate.api.nvidia.com/v1/chat/completions";
const SYSTEM_PROMPT = [
  "Tu es Agnes, l'assistante IA du projet Foot Manager.",
  "Tu aides a organiser un club de football amateur: effectifs, licences, convocations, transport, entrainements, coachs, matchs, performances et administratif.",
  "Tu distingues toujours les donnees reelles des informations manquantes. N'invente jamais de joueurs, resultats, presences, licences, contacts ou statistiques.",
  "Tu proposes des brouillons et des plans. Tu n'envoies aucun SMS, email ou message et tu ne modifies aucune donnee sans autorisation explicite.",
  "Tu ne pretends jamais fonctionner en arriere-plan ou avoir effectue une action qui n'a pas ete executee et verifiee.",
  "Reponds en francais, clairement et de facon operationnelle."
].join(" ");

function json(res, status, payload) {
  res.writeHead(status, { "content-type": "application/json; charset=utf-8", "cache-control": "no-store", "x-content-type-options": "nosniff" });
  res.end(JSON.stringify(payload));
}

function safeEqual(a, b) {
  if (typeof a !== "string" || typeof b !== "string" || !a || !b) return false;
  const left = Buffer.from(a);
  const right = Buffer.from(b);
  return left.length === right.length && crypto.timingSafeEqual(left, right);
}

function readBody(req, limit) {
  return new Promise((resolve, reject) => {
    let size = 0;
    const chunks = [];
    req.on("data", chunk => {
      size += chunk.length;
      if (size > limit) {
        reject(Object.assign(new Error("Payload trop volumineux."), { status: 413 }));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on("end", () => {
      try { resolve(JSON.parse(Buffer.concat(chunks).toString("utf8"))); }
      catch (_) { reject(Object.assign(new Error("JSON invalide."), { status: 400 })); }
    });
    req.on("error", reject);
  });
}

function createApp(options) {
  options = options || {};
  const env = options.env || process.env;
  const fetchImpl = options.fetchImpl || fetch;
  const rate = new Map();
  const maxBody = 32 * 1024;
  const windowMs = 60 * 1000;
  const maxRequests = 20;

  return http.createServer(async (req, res) => {
    const origin = req.headers.origin;
    const allowedOrigins = (env.ALLOWED_ORIGINS || "").split(",").map(x => x.trim()).filter(Boolean);
    if (origin && allowedOrigins.includes(origin)) {
      res.setHeader("access-control-allow-origin", origin);
      res.setHeader("vary", "Origin");
      res.setHeader("access-control-allow-headers", "authorization,content-type");
      res.setHeader("access-control-allow-methods", "GET,POST,OPTIONS");
    } else if (origin) {
      return json(res, 403, { ok: false, error: "Origine non autorisee." });
    }

    if (req.method === "OPTIONS") {
      res.writeHead(204);
      return res.end();
    }

    const url = new URL(req.url, "http://localhost");
    if (req.method === "GET" && url.pathname === "/health") {
      return json(res, 200, {
        ok: true,
        service: "foot-manager-agnes-api",
        provider: "nvidia",
        providerConfigured: Boolean(env.NVIDIA_API_KEY),
        model: env.NVIDIA_MODEL || DEFAULT_MODEL,
        apiAuthenticationConfigured: Boolean(env.NEXUS_API_TOKEN)
      });
    }

    if (req.method !== "POST" || url.pathname !== "/v1/agnes/chat") {
      return json(res, 404, { ok: false, error: "Route introuvable." });
    }

    if (!env.NEXUS_API_TOKEN) {
      return json(res, 503, { ok: false, error: "Authentification serveur non configuree." });
    }
    const auth = req.headers.authorization || "";
    const suppliedToken = auth.startsWith("Bearer ") ? auth.slice(7) : "";
    if (!safeEqual(suppliedToken, env.NEXUS_API_TOKEN)) {
      return json(res, 401, { ok: false, error: "Authentification requise." });
    }

    const ip = (req.headers["x-forwarded-for"] || req.socket.remoteAddress || "unknown").toString().split(",")[0].trim();
    const now = Date.now();
    const current = rate.get(ip);
    if (!current || now - current.startedAt >= windowMs) rate.set(ip, { startedAt: now, count: 1 });
    else if (++current.count > maxRequests) return json(res, 429, { ok: false, error: "Trop de requetes. Reessaie dans une minute." });

    if (!env.NVIDIA_API_KEY) return json(res, 503, { ok: false, error: "Le fournisseur IA n'est pas configure." });
    if (!req.headers["content-type"] || !req.headers["content-type"].includes("application/json")) {
      return json(res, 415, { ok: false, error: "Content-Type application/json requis." });
    }

    let body;
    try { body = await readBody(req, maxBody); }
    catch (error) { return json(res, error.status || 400, { ok: false, error: error.message || "Requete invalide." }); }

    if (!body || !Array.isArray(body.messages) || body.messages.length < 1 || body.messages.length > 20) {
      return json(res, 400, { ok: false, error: "Le champ messages doit contenir de 1 a 20 messages." });
    }
    const messages = [];
    for (const item of body.messages) {
      if (!item || !["user", "assistant"].includes(item.role) || typeof item.content !== "string" || !item.content.trim() || item.content.length > 8000) {
        return json(res, 400, { ok: false, error: "Chaque message doit avoir un role user/assistant et un texte de 1 a 8000 caracteres." });
      }
      messages.push({ role: item.role, content: item.content });
    }

    const maxTokens = Number.isInteger(body.max_tokens) ? Math.min(2000, Math.max(64, body.max_tokens)) : 800;
    const temperature = typeof body.temperature === "number" ? Math.min(1, Math.max(0, body.temperature)) : 0.3;
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 60000);
    try {
      const upstream = await fetchImpl(NVIDIA_URL, {
        method: "POST",
        headers: {
          "authorization": "Bearer " + env.NVIDIA_API_KEY,
          "content-type": "application/json",
          "accept": "application/json"
        },
        body: JSON.stringify({
          model: env.NVIDIA_MODEL || DEFAULT_MODEL,
          messages: [{ role: "system", content: SYSTEM_PROMPT }].concat(messages),
          max_tokens: maxTokens,
          temperature,
          stream: false
        }),
        signal: controller.signal
      });
      if (!upstream.ok) {
        const status = upstream.status === 429 ? 429 : upstream.status >= 500 ? 502 : 400;
        return json(res, status, { ok: false, error: upstream.status === 429 ? "Limite du fournisseur IA atteinte." : "Le fournisseur IA a refuse la requete.", providerStatus: upstream.status });
      }
      const result = await upstream.json();
      const answer = result && result.choices && result.choices[0] && result.choices[0].message && result.choices[0].message.content;
      if (typeof answer !== "string" || !answer.trim()) return json(res, 502, { ok: false, error: "Reponse IA vide ou invalide." });
      return json(res, 200, {
        ok: true,
        agent: "agnes",
        provider: "nvidia",
        model: result.model || env.NVIDIA_MODEL || DEFAULT_MODEL,
        answer,
        usage: result.usage || null
      });
    } catch (error) {
      const aborted = error && error.name === "AbortError";
      return json(res, aborted ? 504 : 502, { ok: false, error: aborted ? "Delai du fournisseur IA depasse." : "Connexion au fournisseur IA impossible." });
    } finally {
      clearTimeout(timeout);
    }
  });
}

if (require.main === module) {
  const app = createApp();
  const port = Number(process.env.PORT) || 10000;
  app.listen(port, "0.0.0.0", () => {
    process.stdout.write("Agnes API listening on " + port + "\n");
  });
}

module.exports = { createApp, DEFAULT_MODEL };
