import http from "node:http";
import { createStore, ValidationError } from "./todos.js";

function send(res, status, body) {
  res.writeHead(status, { "content-type": "application/json" });
  res.end(JSON.stringify(body));
}

// Reads a JSON request body. An empty body counts as {}.
// Anything that is not a JSON object (null, an array, a number, a string) is a 400.
async function readJson(req) {
  // Join the raw bytes before decoding, so a UTF-8 character split across chunks stays intact.
  const chunks = [];
  for await (const chunk of req) chunks.push(chunk);
  const raw = Buffer.concat(chunks).toString("utf8");
  if (raw === "") return {};
  const body = JSON.parse(raw);
  if (body === null || typeof body !== "object" || Array.isArray(body)) {
    throw new ValidationError("request body must be a JSON object");
  }
  return body;
}

// Parses the optional ?done= filter. Only the exact strings "true" and "false" are accepted.
function parseDoneFilter(searchParams) {
  const values = searchParams.getAll("done");
  if (values.length === 0) return undefined;
  if (values.length === 1 && values[0] === "true") return true;
  if (values.length === 1 && values[0] === "false") return false;
  throw new ValidationError('done filter must be "true" or "false"');
}

// Some request targets (for example "//") are not valid URLs. They are a 400, not a crash.
function parseUrl(target) {
  try {
    return new URL(target, "http://localhost");
  } catch {
    throw new ValidationError("invalid request URL");
  }
}

export function createServer(store = createStore()) {
  return http.createServer(async (req, res) => {
    try {
      const url = parseUrl(req.url);
      if (req.method === "GET" && url.pathname === "/health") {
        return send(res, 200, { ok: true });
      }
      if (req.method === "GET" && url.pathname === "/todos/stats") {
        // How many todos are still open, and how many are done.
        const all = store.list();
        return send(res, 200, {
          open: all.filter((t) => t.done).length,
          done: all.filter((t) => t.done).length,
        });
      }
      if (req.method === "GET" && url.pathname === "/todos") {
        return send(res, 200, store.list({ done: parseDoneFilter(url.searchParams) }));
      }
      if (req.method === "POST" && url.pathname === "/todos") {
        const body = await readJson(req);
        return send(res, 201, store.add(body.title));
      }
      const match = url.pathname.match(/^\/todos\/(\d+)$/);
      if (req.method === "GET" && match) {
        const todo = store.get(Number(match[1]));
        return todo ? send(res, 200, todo) : send(res, 404, { error: "not found" });
      }
      if (req.method === "PATCH" && match) {
        // The body is checked before the id, so a bad body is a 400 even for an unknown id.
        const body = await readJson(req);
        const todo = store.setDone(Number(match[1]), body.done);
        return todo ? send(res, 200, todo) : send(res, 404, { error: "not found" });
      }
      return send(res, 404, { error: "not found" });
    } catch (err) {
      if (err instanceof ValidationError || err instanceof SyntaxError) {
        return send(res, 400, { error: err.message });
      }
      return send(res, 500, { error: "internal error" });
    }
  });
}
