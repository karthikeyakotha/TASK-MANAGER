import {
  createTask,
  deleteTask,
  listTasks,
  updateTask,
} from "../server/src/tasks-service.js";

export default async function handler(req, res) {
  try {
    if (req.method === "GET") {
      const result = await listTasks();
      return res.status(result.status).json(result.body);
    }

    if (req.method === "POST") {
      const result = await createTask(req.body);
      return res.status(result.status).json(result.body);
    }

    if (req.method === "PATCH") {
      const result = await updateTask(req.query.id, req.body);
      if (result.status === 204) return res.status(204).end();
      return res.status(result.status).json(result.body);
    }

    if (req.method === "DELETE") {
      const result = await deleteTask(req.query.id);
      if (result.status === 204) return res.status(204).end();
      return res.status(result.status).json(result.body);
    }

    res.setHeader("Allow", "GET, POST, PATCH, DELETE");
    return res.status(405).json({ error: "method not allowed" });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: "internal server error" });
  }
}
