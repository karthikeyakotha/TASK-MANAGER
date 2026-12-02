import { store } from "./store.js";

export async function listTasks() {
  return { status: 200, body: await store.list() };
}

export async function createTask(payload) {
  const title = typeof payload?.title === "string" ? payload.title.trim() : "";
  if (!title) {
    return { status: 400, body: { error: "title is required" } };
  }
  return { status: 201, body: await store.create(title) };
}

export async function updateTask(id, payload) {
  if (!id) {
    return { status: 400, body: { error: "id is required" } };
  }

  const changes = {};
  if (typeof payload?.title === "string") {
    const title = payload.title.trim();
    if (!title) {
      return { status: 400, body: { error: "title cannot be empty" } };
    }
    changes.title = title;
  }
  if (typeof payload?.completed === "boolean") {
    changes.completed = payload.completed;
  }
  if (Object.keys(changes).length === 0) {
    return { status: 400, body: { error: "nothing to update" } };
  }

  const task = await store.update(id, changes);
  if (!task) {
    return { status: 404, body: { error: "task not found" } };
  }
  return { status: 200, body: task };
}

export async function deleteTask(id) {
  if (!id) {
    return { status: 400, body: { error: "id is required" } };
  }

  const removed = await store.remove(id);
  if (!removed) {
    return { status: 404, body: { error: "task not found" } };
  }
  return { status: 204 };
}
