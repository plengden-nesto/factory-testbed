import { test } from "node:test";
import assert from "node:assert/strict";
import { createStore, ValidationError } from "../../src/todos.js";

test("add trims the title and starts not done", () => {
  const store = createStore();
  assert.deepEqual(store.add("  buy milk "), { id: 1, title: "buy milk", done: false });
});

test("add rejects an empty title", () => {
  const store = createStore();
  assert.throws(() => store.add("   "), ValidationError);
});

test("ids are unique and increase", () => {
  const store = createStore();
  const a = store.add("a");
  const b = store.add("b");
  assert.ok(b.id > a.id);
});

test("setDone marks a todo done and back again", () => {
  const store = createStore();
  const a = store.add("a");
  assert.deepEqual(store.setDone(a.id, true), { id: a.id, title: "a", done: true });
  assert.equal(store.get(a.id).done, true);
  assert.deepEqual(store.setDone(a.id, false), { id: a.id, title: "a", done: false });
});

test("setDone rejects anything but a boolean", () => {
  const store = createStore();
  const a = store.add("a");
  for (const bad of ["true", 1, 0, null, undefined, {}]) {
    assert.throws(() => store.setDone(a.id, bad), ValidationError);
  }
  assert.equal(store.get(a.id).done, false);
});

test("setDone returns null for an unknown id", () => {
  const store = createStore();
  assert.equal(store.setDone(42, true), null);
});

test("list filters by done state and keeps insertion order", () => {
  const store = createStore();
  const a = store.add("a");
  const b = store.add("b");
  const c = store.add("c");
  store.setDone(b.id, true);
  assert.deepEqual(store.list().map((t) => t.id), [a.id, b.id, c.id]);
  assert.deepEqual(store.list({ done: true }).map((t) => t.id), [b.id]);
  assert.deepEqual(store.list({ done: false }).map((t) => t.id), [a.id, c.id]);
  assert.throws(() => store.list({ done: "true" }), ValidationError);
});

test("returned todos are copies", () => {
  const store = createStore();
  const a = store.add("a");
  a.done = true;
  store.list()[0].title = "changed";
  store.get(a.id).done = true;
  assert.deepEqual(store.get(a.id), { id: a.id, title: "a", done: false });
});
