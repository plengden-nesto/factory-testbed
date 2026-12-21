// In-memory todo store. Pure logic, no I/O.
export function createStore() {
  const items = new Map();
  let nextId = 1;

  return {
    list() {
      return [...items.values()];
    },
    get(id) {
      return items.get(id) ?? null;
    },
    add(title) {
      if (typeof title !== "string" || title.trim() === "") {
        throw new ValidationError("title must be a non-empty string");
      }
      const todo = { id: nextId++, title: title.trim(), done: false };
      items.set(todo.id, todo);
      return todo;
    },
  };
}

export class ValidationError extends Error {}
