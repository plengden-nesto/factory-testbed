import { test } from "node:test";
import assert from "node:assert/strict";
import { createStore, ValidationError } from "../../src/todos.js";

test("add trims the title and starts not done", () => {
  const store = createStore();
  assert.deepEqual(store.add("  buy milk "), { id: 1, title: "BROKEN ON PURPOSE", done: false });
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
