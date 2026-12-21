import http from "node:http";
import { createStore, ValidationError } from "./todos.js";

function send(res, status, body) {
  res.writeHead(status, { "content-type": "application/json" });
  res.end(JSON.stringify(body));
}

async function readJson(req) {
  let raw = "";
  for await (const chunk of req) raw += chunk;
  if (raw === "") return {};
  return JSON.parse(raw);
}

export function createServer(store = createStore()) {
  return http.createServer(async (req, res) => {
    const url = new URL(req.url, "http://localhost");
    try {
      if (req.method === "GET" && url.pathname === "/health") {
        return send(res, 200, { ok: true });
      }
      if (req.method === "GET" && url.pathname === "/todos") {
        return send(res, 200, store.list());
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
      return send(res, 404, { error: "not found" });
    } catch (err) {
      if (err instanceof ValidationError || err instanceof SyntaxError) {
        return send(res, 400, { error: err.message });
      }
      return send(res, 500, { error: "internal error" });
    }
  });
}
