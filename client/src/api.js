async function request(url, init) {
  const res = await fetch(url, {
    headers: { "Content-Type": "application/json" },
    ...init,
  });
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(body.error ?? `Request failed: ${res.status}`);
  }
  if (res.status === 204) return undefined;
  return res.json();
}

export const api = {
  list: () => request("/api/tasks"),
  create: (title) =>
    request("/api/tasks", {
      method: "POST",
      body: JSON.stringify({ title }),
    }),
  update: (id, changes) =>
    request(`/api/tasks?id=${encodeURIComponent(id)}`, {
      method: "PATCH",
      body: JSON.stringify(changes),
    }),
  remove: (id) =>
    request(`/api/tasks?id=${encodeURIComponent(id)}`, { method: "DELETE" }),
};
