import { test } from "node:test";
import assert from "node:assert/strict";
import { startApp } from "./helpers.js";

test("a user can create a todo and read it back", async () => {
  const app = await startApp();
  try {
    const created = await app.call("POST", "/todos", { title: "write tests" });
    assert.equal(created.status, 201);
    const fetched = await app.call("GET", `/todos/${created.body.id}`);
    assert.deepEqual(fetched.body, { id: created.body.id, title: "write tests", done: false });
    const all = await app.call("GET", "/todos");
    assert.equal(all.body.length, 1);
  } finally {
    await app.close();
  }
});

test("bad input gets a 400, not a crash", async () => {
  const app = await startApp();
  try {
    assert.equal((await app.call("POST", "/todos", { title: "" })).status, 400);
    assert.equal((await app.call("GET", "/health")).status, 200);
  } finally {
    await app.close();
  }
});

test("an unknown todo is a 404", async () => {
  const app = await startApp();
  try {
    assert.equal((await app.call("GET", "/todos/999")).status, 404);
  } finally {
    await app.close();
  }
});
