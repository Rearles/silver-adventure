var __defProp = Object.defineProperty;
var __name = (target, value) => __defProp(target, "name", { value, configurable: true });

// src/app/models/projection.ts
function stripGmNotes(person) {
  const { gmNotes, ...playerFacing } = person;
  void gmNotes;
  return playerFacing;
}
__name(stripGmNotes, "stripGmNotes");
function toPlayerPeople(people) {
  const visible = people.filter((person) => person.visibility === "known");
  const visibleIds = new Set(visible.map((person) => person.id));
  return visible.map((person) => {
    const playerFacing = stripGmNotes(person);
    return {
      ...playerFacing,
      parentIds: person.hideParentage ? [] : person.parentIds.filter((id) => visibleIds.has(id)),
      spouseIds: person.spouseIds.filter((id) => visibleIds.has(id)),
      hideParentage: false
    };
  });
}
__name(toPlayerPeople, "toPlayerPeople");
function toPlayerEvents(events, people) {
  const visiblePersonIds = new Set(
    people.filter((person) => person.visibility === "known").map((person) => person.id)
  );
  return events.filter((event) => event.visibility === "known").map((event) => ({
    ...event,
    relatedPersonIds: event.relatedPersonIds.filter((id) => visiblePersonIds.has(id))
  }));
}
__name(toPlayerEvents, "toPlayerEvents");
function toPlayerLore(lore, people, events) {
  const visiblePersonIds = new Set(
    people.filter((person) => person.visibility === "known").map((person) => person.id)
  );
  const visibleEventIds = new Set(
    events.filter((event) => event.visibility === "known").map((event) => event.id)
  );
  const visibleLore = lore.filter((doc) => doc.visibility === "known");
  const visibleLoreIds = new Set(visibleLore.map((doc) => doc.id));
  return visibleLore.map((doc) => ({
    ...doc,
    relatedPersonIds: doc.relatedPersonIds.filter((id) => visiblePersonIds.has(id)),
    relatedEventIds: doc.relatedEventIds.filter((id) => visibleEventIds.has(id)),
    relatedLoreIds: doc.relatedLoreIds.filter((id) => visibleLoreIds.has(id))
  }));
}
__name(toPlayerLore, "toPlayerLore");

// worker/auth.ts
var TOKEN_TTL_SECONDS = 60 * 60 * 12;
function base64UrlEncode(bytes) {
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}
__name(base64UrlEncode, "base64UrlEncode");
function base64UrlDecode(value) {
  const padded = value.replace(/-/g, "+").replace(/_/g, "/").padEnd(Math.ceil(value.length / 4) * 4, "=");
  const binary = atob(padded);
  return Uint8Array.from(binary, (char) => char.charCodeAt(0));
}
__name(base64UrlDecode, "base64UrlDecode");
function hmacKey(secret) {
  return crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign", "verify"]
  );
}
__name(hmacKey, "hmacKey");
async function issueSessionToken(env) {
  const payload = { exp: Math.floor(Date.now() / 1e3) + TOKEN_TTL_SECONDS };
  const payloadBytes = new TextEncoder().encode(JSON.stringify(payload));
  const key = await hmacKey(env.SESSION_SECRET);
  const signature = await crypto.subtle.sign("HMAC", key, payloadBytes);
  return `${base64UrlEncode(payloadBytes)}.${base64UrlEncode(new Uint8Array(signature))}`;
}
__name(issueSessionToken, "issueSessionToken");
async function verifySessionToken(token, env) {
  const [payloadPart, signaturePart] = token.split(".");
  if (payloadPart === void 0 || signaturePart === void 0) return false;
  let payloadBytes;
  let signatureBytes;
  try {
    payloadBytes = base64UrlDecode(payloadPart);
    signatureBytes = base64UrlDecode(signaturePart);
  } catch {
    return false;
  }
  const key = await hmacKey(env.SESSION_SECRET);
  const valid = await crypto.subtle.verify("HMAC", key, signatureBytes, payloadBytes);
  if (!valid) return false;
  try {
    const payload = JSON.parse(new TextDecoder().decode(payloadBytes));
    return typeof payload.exp === "number" && payload.exp > Math.floor(Date.now() / 1e3);
  } catch {
    return false;
  }
}
__name(verifySessionToken, "verifySessionToken");
async function checkPassword(candidate, env) {
  if (candidate.length === 0) return false;
  const key = await hmacKey(env.SESSION_SECRET);
  const [candidateDigest, actualDigest] = await Promise.all([
    crypto.subtle.sign("HMAC", key, new TextEncoder().encode(candidate)),
    crypto.subtle.sign("HMAC", key, new TextEncoder().encode(env.GM_PASSWORD))
  ]);
  const a = new Uint8Array(candidateDigest);
  const b = new Uint8Array(actualDigest);
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i += 1) diff |= a[i] ^ b[i];
  return diff === 0;
}
__name(checkPassword, "checkPassword");

// worker/world-room.ts
import { DurableObject } from "cloudflare:workers";
var WorldRoom = class extends DurableObject {
  static {
    __name(this, "WorldRoom");
  }
  async fetch(request) {
    if (request.headers.get("Upgrade") !== "websocket") {
      return new Response("Expected a WebSocket upgrade", { status: 426 });
    }
    const pair = new WebSocketPair();
    const [client, server] = Object.values(pair);
    this.ctx.acceptWebSocket(server);
    return new Response(null, { status: 101, webSocket: client });
  }
  /** RPC target from the Worker's write route (index.ts) after a successful R2 write. */
  async broadcast(kind, payload) {
    const message = JSON.stringify({ kind, payload });
    for (const socket of this.ctx.getWebSockets()) {
      try {
        socket.send(message);
      } catch {
      }
    }
  }
  // Hibernation API lifecycle hooks. This room is a broadcast-only relay —
  // clients never send anything meaningful, and there's no per-socket state
  // to clean up on close (getWebSockets() reflects the live set on its own)
  // — so both are intentionally inert, present only because the runtime
  // expects a handler once acceptWebSocket() is in use.
  async webSocketMessage(_ws, _message) {
  }
  async webSocketClose(_ws, _code, _reason, _wasClean) {
  }
};

// worker/index.ts
var JSON_HEADERS = { "Content-Type": "application/json" };
function peopleKey(world) {
  return `${world}.json`;
}
__name(peopleKey, "peopleKey");
function eventsKey(world) {
  return `${world}-events.json`;
}
__name(eventsKey, "eventsKey");
function loreKey(world) {
  return `${world}-lore.json`;
}
__name(loreKey, "loreKey");
function jsonError(status, error) {
  return new Response(JSON.stringify({ error }), { status, headers: JSON_HEADERS });
}
__name(jsonError, "jsonError");
async function isAuthenticated(request, env) {
  const header = request.headers.get("Authorization") ?? "";
  const token = header.startsWith("Bearer ") ? header.slice("Bearer ".length) : "";
  return token !== "" && await verifySessionToken(token, env);
}
__name(isAuthenticated, "isAuthenticated");
async function rejectStaleToken(request, env) {
  if (request.headers.get("Authorization") === null) return null;
  return await isAuthenticated(request, env) ? null : jsonError(401, "session expired");
}
__name(rejectStaleToken, "rejectStaleToken");
async function readR2Json(env, key) {
  const object = await env.WORLD_BUCKET.get(key);
  if (object === null) return null;
  try {
    return JSON.parse(await object.text());
  } catch {
    return null;
  }
}
__name(readR2Json, "readR2Json");
async function readPeople(request, env, world) {
  const stale = await rejectStaleToken(request, env);
  if (stale !== null) return stale;
  const people = (await readR2Json(env, peopleKey(world)))?.people ?? [];
  if (await isAuthenticated(request, env)) {
    return new Response(JSON.stringify({ people }), { status: 200, headers: JSON_HEADERS });
  }
  const projected = { people: toPlayerPeople(people) };
  return new Response(JSON.stringify(projected), { status: 200, headers: JSON_HEADERS });
}
__name(readPeople, "readPeople");
async function readEvents(request, env, world) {
  const stale = await rejectStaleToken(request, env);
  if (stale !== null) return stale;
  const events = (await readR2Json(env, eventsKey(world)))?.events ?? [];
  if (await isAuthenticated(request, env)) {
    return new Response(JSON.stringify({ events }), { status: 200, headers: JSON_HEADERS });
  }
  const people = (await readR2Json(env, peopleKey(world)))?.people ?? [];
  const projected = { events: toPlayerEvents(events, people) };
  return new Response(JSON.stringify(projected), { status: 200, headers: JSON_HEADERS });
}
__name(readEvents, "readEvents");
async function readLore(request, env, world) {
  const stale = await rejectStaleToken(request, env);
  if (stale !== null) return stale;
  const lore = (await readR2Json(env, loreKey(world)))?.lore ?? [];
  if (await isAuthenticated(request, env)) {
    return new Response(JSON.stringify({ lore }), { status: 200, headers: JSON_HEADERS });
  }
  const people = (await readR2Json(env, peopleKey(world)))?.people ?? [];
  const events = (await readR2Json(env, eventsKey(world)))?.events ?? [];
  const projected = { lore: toPlayerLore(lore, people, events) };
  return new Response(JSON.stringify(projected), { status: 200, headers: JSON_HEADERS });
}
__name(readLore, "readLore");
async function handleAuth(request, env) {
  let body;
  try {
    body = await request.json();
  } catch {
    return jsonError(400, "invalid JSON body");
  }
  const password = typeof body === "object" && body !== null && "password" in body ? body.password : void 0;
  if (typeof password !== "string" || !await checkPassword(password, env)) {
    return jsonError(401, "invalid password");
  }
  const token = await issueSessionToken(env);
  return new Response(JSON.stringify({ token }), { status: 200, headers: JSON_HEADERS });
}
__name(handleAuth, "handleAuth");
async function requireSession(request, env) {
  const header = request.headers.get("Authorization") ?? "";
  const token = header.startsWith("Bearer ") ? header.slice("Bearer ".length) : "";
  if (token === "" || !await verifySessionToken(token, env)) {
    return jsonError(401, "missing or invalid session token");
  }
  return null;
}
__name(requireSession, "requireSession");
function hasArrayField(value, field) {
  return typeof value === "object" && value !== null && Array.isArray(value[field]);
}
__name(hasArrayField, "hasArrayField");
async function handleWriteWorld(request, env, world, kind) {
  const unauthorized = await requireSession(request, env);
  if (unauthorized !== null) return unauthorized;
  const text = await request.text();
  let parsed;
  try {
    parsed = JSON.parse(text);
  } catch {
    return jsonError(400, "invalid JSON body");
  }
  const field = kind === "people" ? "people" : kind === "events" ? "events" : "lore";
  if (!hasArrayField(parsed, field)) {
    return jsonError(400, `expected { ${field}: [...] }`);
  }
  const key = kind === "people" ? peopleKey(world) : kind === "events" ? eventsKey(world) : loreKey(world);
  await env.WORLD_BUCKET.put(key, text, { httpMetadata: { contentType: "application/json" } });
  const stub = env.WORLD_ROOM.get(env.WORLD_ROOM.idFromName(world));
  await stub.broadcast(kind, await playerFilteredBroadcast(kind, parsed, env, world));
  return new Response(JSON.stringify({ ok: true }), { status: 200, headers: JSON_HEADERS });
}
__name(handleWriteWorld, "handleWriteWorld");
async function playerFilteredBroadcast(kind, parsed, env, world) {
  if (kind === "people") {
    const people2 = parsed.people;
    return JSON.stringify({ people: toPlayerPeople(people2) });
  }
  if (kind === "events") {
    const events2 = parsed.events;
    const people2 = (await readR2Json(env, peopleKey(world)))?.people ?? [];
    return JSON.stringify({ events: toPlayerEvents(events2, people2) });
  }
  const lore = parsed.lore;
  const people = (await readR2Json(env, peopleKey(world)))?.people ?? [];
  const events = (await readR2Json(env, eventsKey(world)))?.events ?? [];
  return JSON.stringify({ lore: toPlayerLore(lore, people, events) });
}
__name(playerFilteredBroadcast, "playerFilteredBroadcast");
var worker_default = {
  async fetch(request, env) {
    const url = new URL(request.url);
    const segments = url.pathname.split("/").filter((segment) => segment !== "");
    if (request.method === "POST" && segments.length === 2 && segments[0] === "api" && segments[1] === "auth") {
      return handleAuth(request, env);
    }
    if (segments[0] === "api" && segments[1] === "world" && segments[2] !== void 0) {
      const world = decodeURIComponent(segments[2]);
      if (segments.length === 3) {
        if (request.method === "GET") return readPeople(request, env, world);
        if (request.method === "POST") return handleWriteWorld(request, env, world, "people");
      }
      if (segments.length === 4 && segments[3] === "events") {
        if (request.method === "GET") return readEvents(request, env, world);
        if (request.method === "POST") return handleWriteWorld(request, env, world, "events");
      }
      if (segments.length === 4 && segments[3] === "lore") {
        if (request.method === "GET") return readLore(request, env, world);
        if (request.method === "POST") return handleWriteWorld(request, env, world, "lore");
      }
      if (segments.length === 4 && segments[3] === "live" && request.method === "GET") {
        const stub = env.WORLD_ROOM.get(env.WORLD_ROOM.idFromName(world));
        return stub.fetch(request);
      }
    }
    return new Response("Not found", { status: 404 });
  }
};

// node_modules/wrangler/templates/middleware/middleware-ensure-req-body-drained.ts
var drainBody = /* @__PURE__ */ __name(async (request, env, _ctx, middlewareCtx) => {
  try {
    return await middlewareCtx.next(request, env);
  } finally {
    try {
      if (request.body !== null && !request.bodyUsed) {
        const reader = request.body.getReader();
        while (!(await reader.read()).done) {
        }
      }
    } catch (e) {
      console.error("Failed to drain the unused request body.", e);
    }
  }
}, "drainBody");
var middleware_ensure_req_body_drained_default = drainBody;

// node_modules/wrangler/templates/middleware/middleware-miniflare3-json-error.ts
function reduceError(e) {
  return {
    name: e?.name,
    message: e?.message ?? String(e),
    stack: e?.stack,
    cause: e?.cause === void 0 ? void 0 : reduceError(e.cause)
  };
}
__name(reduceError, "reduceError");
var jsonError2 = /* @__PURE__ */ __name(async (request, env, _ctx, middlewareCtx) => {
  try {
    return await middlewareCtx.next(request, env);
  } catch (e) {
    const error = reduceError(e);
    const body = JSON.stringify(error);
    const headers = {
      "Content-Type": "application/json",
      "MF-Experimental-Error-Stack": "true"
    };
    const encoded = encodeURIComponent(body);
    if (encoded.length <= 8192) {
      headers["MF-Experimental-Error-Stack-Payload"] = encoded;
    }
    return new Response(body, { status: 500, headers });
  }
}, "jsonError");
var middleware_miniflare3_json_error_default = jsonError2;

// .wrangler/tmp/bundle-9bK1fc/middleware-insertion-facade.js
var __INTERNAL_WRANGLER_MIDDLEWARE__ = [
  middleware_ensure_req_body_drained_default,
  middleware_miniflare3_json_error_default
];
var middleware_insertion_facade_default = worker_default;

// node_modules/wrangler/templates/middleware/common.ts
var __facade_middleware__ = [];
function __facade_register__(...args) {
  __facade_middleware__.push(...args.flat());
}
__name(__facade_register__, "__facade_register__");
function __facade_invokeChain__(request, env, ctx, dispatch, middlewareChain) {
  const [head, ...tail] = middlewareChain;
  const middlewareCtx = {
    dispatch,
    next(newRequest, newEnv) {
      return __facade_invokeChain__(newRequest, newEnv, ctx, dispatch, tail);
    }
  };
  return head(request, env, ctx, middlewareCtx);
}
__name(__facade_invokeChain__, "__facade_invokeChain__");
function __facade_invoke__(request, env, ctx, dispatch, finalMiddleware) {
  return __facade_invokeChain__(request, env, ctx, dispatch, [
    ...__facade_middleware__,
    finalMiddleware
  ]);
}
__name(__facade_invoke__, "__facade_invoke__");

// .wrangler/tmp/bundle-9bK1fc/middleware-loader.entry.ts
var __Facade_ScheduledController__ = class ___Facade_ScheduledController__ {
  constructor(scheduledTime, cron, noRetry) {
    this.scheduledTime = scheduledTime;
    this.cron = cron;
    this.#noRetry = noRetry;
  }
  scheduledTime;
  cron;
  static {
    __name(this, "__Facade_ScheduledController__");
  }
  #noRetry;
  noRetry() {
    if (!(this instanceof ___Facade_ScheduledController__)) {
      throw new TypeError("Illegal invocation");
    }
    this.#noRetry();
  }
};
function wrapExportedHandler(worker) {
  if (__INTERNAL_WRANGLER_MIDDLEWARE__ === void 0 || __INTERNAL_WRANGLER_MIDDLEWARE__.length === 0) {
    return worker;
  }
  for (const middleware of __INTERNAL_WRANGLER_MIDDLEWARE__) {
    __facade_register__(middleware);
  }
  const fetchDispatcher = /* @__PURE__ */ __name(function(request, env, ctx) {
    if (worker.fetch === void 0) {
      throw new Error("Handler does not export a fetch() function.");
    }
    return worker.fetch(request, env, ctx);
  }, "fetchDispatcher");
  return {
    ...worker,
    fetch(request, env, ctx) {
      const dispatcher = /* @__PURE__ */ __name(function(type, init) {
        if (type === "scheduled" && worker.scheduled !== void 0) {
          const controller = new __Facade_ScheduledController__(
            Date.now(),
            init.cron ?? "",
            () => {
            }
          );
          return worker.scheduled(controller, env, ctx);
        }
      }, "dispatcher");
      return __facade_invoke__(request, env, ctx, dispatcher, fetchDispatcher);
    }
  };
}
__name(wrapExportedHandler, "wrapExportedHandler");
function wrapWorkerEntrypoint(klass) {
  if (__INTERNAL_WRANGLER_MIDDLEWARE__ === void 0 || __INTERNAL_WRANGLER_MIDDLEWARE__.length === 0) {
    return klass;
  }
  for (const middleware of __INTERNAL_WRANGLER_MIDDLEWARE__) {
    __facade_register__(middleware);
  }
  return class extends klass {
    #fetchDispatcher = /* @__PURE__ */ __name((request, env, ctx) => {
      this.env = env;
      this.ctx = ctx;
      if (super.fetch === void 0) {
        throw new Error("Entrypoint class does not define a fetch() function.");
      }
      return super.fetch(request);
    }, "#fetchDispatcher");
    #dispatcher = /* @__PURE__ */ __name((type, init) => {
      if (type === "scheduled" && super.scheduled !== void 0) {
        const controller = new __Facade_ScheduledController__(
          Date.now(),
          init.cron ?? "",
          () => {
          }
        );
        return super.scheduled(controller);
      }
    }, "#dispatcher");
    fetch(request) {
      return __facade_invoke__(
        request,
        this.env,
        this.ctx,
        this.#dispatcher,
        this.#fetchDispatcher
      );
    }
  };
}
__name(wrapWorkerEntrypoint, "wrapWorkerEntrypoint");
var WRAPPED_ENTRY;
if (typeof middleware_insertion_facade_default === "object") {
  WRAPPED_ENTRY = wrapExportedHandler(middleware_insertion_facade_default);
} else if (typeof middleware_insertion_facade_default === "function") {
  WRAPPED_ENTRY = wrapWorkerEntrypoint(middleware_insertion_facade_default);
}
var middleware_loader_entry_default = WRAPPED_ENTRY;
export {
  WorldRoom,
  __INTERNAL_WRANGLER_MIDDLEWARE__,
  middleware_loader_entry_default as default
};
//# sourceMappingURL=index.js.map
