// Acceptance tests for the first task: mark a todo done, filter by done state.
// Written before the code. Review these, then leave them alone.
import { test } from "node:test";
import assert from "node:assert/strict";
import { startApp } from "./helpers.js";

async function withTwoTodos(fn) {
  const app = await startApp();
  try {
    const a = (await app.call("POST", "/todos", { title: "buy milk" })).body;
    const b = (await app.call("POST", "/todos", { title: "write report" })).body;
    await fn(app, a, b);
  } finally {
    await app.close();
  }
}

test("a user can mark a todo done and it stays done", async () => {
  await withTwoTodos(async (app, a) => {
    const res = await app.call("PATCH", `/todos/${a.id}`, { done: true });
    assert.equal(res.status, 200);
    assert.deepEqual(res.body, { id: a.id, title: "buy milk", done: true });
    assert.equal((await app.call("GET", `/todos/${a.id}`)).body.done, true);
  });
});

test("a user can un-mark a todo", async () => {
  await withTwoTodos(async (app, a) => {
    await app.call("PATCH", `/todos/${a.id}`, { done: true });
    const res = await app.call("PATCH", `/todos/${a.id}`, { done: false });
    assert.equal(res.body.done, false);
  });
});

test("marking one todo does not touch the others", async () => {
  await withTwoTodos(async (app, a, b) => {
    await app.call("PATCH", `/todos/${a.id}`, { done: true });
    assert.deepEqual((await app.call("GET", `/todos/${b.id}`)).body, { id: b.id, title: "write report", done: false });
  });
});

test("the list can be filtered by done state", async () => {
  await withTwoTodos(async (app, a, b) => {
    await app.call("PATCH", `/todos/${a.id}`, { done: true });
    assert.deepEqual((await app.call("GET", "/todos?done=true")).body.map((t) => t.id), [a.id]);
    assert.deepEqual((await app.call("GET", "/todos?done=false")).body.map((t) => t.id), [b.id]);
    assert.equal((await app.call("GET", "/todos")).body.length, 2);
  });
});

test("bad input is a 4xx, never a 500", async () => {
  await withTwoTodos(async (app, a) => {
    assert.equal((await app.call("PATCH", "/todos/999", { done: true })).status, 404);
    assert.equal((await app.call("PATCH", `/todos/${a.id}`, { done: "yes" })).status, 400);
    assert.equal((await app.call("GET", "/todos?done=maybe")).status, 400);
  });
});
