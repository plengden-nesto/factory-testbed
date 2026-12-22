// In-memory todo store. Pure logic, no I/O.
// Every method returns copies, so callers cannot change stored todos by accident.
export function createStore() {
  const items = new Map();
  let nextId = 1;

  return {
    // With no filter, returns every todo. With { done: true|false }, only those in that state.
    list({ done } = {}) {
      if (done !== undefined && typeof done !== "boolean") {
        throw new ValidationError("done filter must be a boolean");
      }
      const all = [...items.values()];
      const picked = done === undefined ? all : all.filter((t) => t.done === done);
      return picked.map(copy);
    },
    get(id) {
      const todo = items.get(id);
      return todo ? copy(todo) : null;
    },
    add(title) {
      if (typeof title !== "string" || title.trim() === "") {
        throw new ValidationError("title must be a non-empty string");
      }
      const todo = { id: nextId++, title: title.trim(), done: false };
      items.set(todo.id, todo);
      return copy(todo);
    },
    // Marks a todo done or not done. Returns the updated todo, or null if the id is unknown.
    setDone(id, done) {
      if (typeof done !== "boolean") {
        throw new ValidationError("done must be true or false");
      }
      const todo = items.get(id);
      if (!todo) return null;
      todo.done = done;
      return copy(todo);
    },
  };
}

function copy(todo) {
  return { ...todo };
}

export class ValidationError extends Error {}
