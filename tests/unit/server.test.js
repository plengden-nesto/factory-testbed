// Edge cases for the HTTP layer that the acceptance tests do not cover.
import { test } from "node:test";
import assert from "node:assert/strict";
import { createServer } from "../../src/server.js";

async function withApp(fn) {
  const server = createServer();
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const base = `http://127.0.0.1:${server.address().port}`;
  const raw = async (method, path, body) => {
    const res = await fetch(base + path, {
      method,
      headers: body === undefined ? {} : { "content-type": "application/json" },
      body,
    });
    return { status: res.status, body: await res.json() };
  };
  try {
    await fn(raw);
  } finally {
    await new Promise((r) => server.close(r));
  }
}

test("done filter accepts only one exact true or false", async () => {
  await withApp(async (raw) => {
    for (const q of ["done=", "done=TRUE", "done=1", "done=yes", "done=true&done=false", "done=true&done=true"]) {
      assert.equal((await raw("GET", `/todos?${q}`)).status, 400, q);
    }
    assert.equal((await raw("GET", "/todos?done=true")).status, 200);
    assert.equal((await raw("GET", "/todos?other=1")).status, 200);
  });
});

test("a body that is not a JSON object is a 400 for POST and PATCH", async () => {
  await withApp(async (raw) => {
    const created = await raw("POST", "/todos", JSON.stringify({ title: "a" }));
    const id = created.body.id;
    for (const body of ["null", "[]", "42", '"text"', "true", "not json"]) {
      assert.equal((await raw("POST", "/todos", body)).status, 400, `POST ${body}`);
      assert.equal((await raw("PATCH", `/todos/${id}`, body)).status, 400, `PATCH ${body}`);
    }
    assert.equal((await raw("GET", "/todos")).body.length, 1);
  });
});

test("PATCH needs a boolean done and leaves the todo alone otherwise", async () => {
  await withApp(async (raw) => {
    const { id } = (await raw("POST", "/todos", JSON.stringify({ title: "a" }))).body;
    for (const body of ["{}", '{"done":null}', '{"done":1}', '{"done":"true"}']) {
      assert.equal((await raw("PATCH", `/todos/${id}`, body)).status, 400, body);
    }
    assert.equal((await raw("PATCH", `/todos/${id}`)).status, 400);
    assert.deepEqual((await raw("GET", `/todos/${id}`)).body, { id, title: "a", done: false });
  });
});

test("unknown paths and methods are still a 404", async () => {
  await withApp(async (raw) => {
    assert.equal((await raw("PATCH", "/todos", "{}")).status, 404);
    assert.equal((await raw("PATCH", "/todos/abc", '{"done":true}')).status, 404);
    assert.equal((await raw("DELETE", "/todos/1")).status, 404);
    assert.equal((await raw("PUT", "/todos/1", '{"done":true}')).status, 404);
    assert.equal((await raw("GET", "/nope")).status, 404);
  });
});

test("an invalid request URL is a 400 and the server keeps running", async () => {
  const net = await import("node:net");
  const server = createServer();
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const { port } = server.address();
  try {
    const reply = await new Promise((resolve, reject) => {
      const sock = net.connect(port, "127.0.0.1", () => sock.end("GET // HTTP/1.1\r\nHost: x\r\nConnection: close\r\n\r\n"));
      let data = "";
      sock.on("data", (d) => (data += d));
      sock.on("end", () => resolve(data));
      sock.on("error", reject);
    });
    assert.match(reply, /^HTTP\/1\.1 400/);
    assert.equal((await fetch(`http://127.0.0.1:${port}/health`)).status, 200);
  } finally {
    await new Promise((r) => server.close(r));
  }
});

test("a UTF-8 character split across body chunks is kept intact", async () => {
  const net = await import("node:net");
  const server = createServer();
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const { port } = server.address();
  try {
    const body = Buffer.from(JSON.stringify({ title: "café" }));
    const cut = body.indexOf(0xc3) + 1; // between the two bytes of "é"
    const reply = await new Promise((resolve, reject) => {
      const sock = net.connect(port, "127.0.0.1", () => {
        sock.write(`POST /todos HTTP/1.1\r\nHost: x\r\nContent-Type: application/json\r\nContent-Length: ${body.length}\r\nConnection: close\r\n\r\n`);
        sock.write(body.subarray(0, cut));
        setTimeout(() => sock.end(body.subarray(cut)), 50);
      });
      let data = "";
      sock.setEncoding("utf8");
      sock.on("data", (d) => (data += d));
      sock.on("end", () => resolve(data));
      sock.on("error", reject);
    });
    assert.match(reply, /^HTTP\/1\.1 201/);
    assert.match(reply, /"title":"café"/); // body may be chunk-encoded, so match the text
    assert.doesNotMatch(reply, /\uFFFD/);
  } finally {
    await new Promise((r) => server.close(r));
  }
});
