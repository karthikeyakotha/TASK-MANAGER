import express from "express";
import { existsSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  createTask,
  deleteTask,
  listTasks,
  updateTask,
} from "./tasks-service.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const CLIENT_DIST = path.resolve(__dirname, "..", "..", "client", "dist");

const app = express();
app.disable("x-powered-by");
app.use(express.json({ limit: "100kb" }));

function send(res, result) {
  if (result.status === 204) {
    return res.status(204).end();
  }
  return res.status(result.status).json(result.body);
}

app.get("/api/health", (_req, res) => {
  res.json({ ok: true, uptime: process.uptime() });
});

app.get("/api/tasks", async (_req, res, next) => {
  try {
    send(res, await listTasks());
  } catch (err) {
    next(err);
  }
});

app.post("/api/tasks", async (req, res, next) => {
  try {
    send(res, await createTask(req.body));
  } catch (err) {
    next(err);
  }
});

// Item operations use ?id=... so the same contract works as a Vercel Function.
app.patch("/api/tasks", async (req, res, next) => {
  try {
    send(res, await updateTask(req.query.id, req.body));
  } catch (err) {
    next(err);
  }
});

app.delete("/api/tasks", async (req, res, next) => {
  try {
    send(res, await deleteTask(req.query.id));
  } catch (err) {
    next(err);
  }
});

app.use("/api", (_req, res) => {
  res.status(404).json({ error: "not found" });
});

// Local `npm start` serves the built client. On Vercel the CDN serves it instead.
if (!process.env.VERCEL && existsSync(CLIENT_DIST)) {
  app.use(
    express.static(CLIENT_DIST, {
      index: false,
      maxAge: "1h",
      setHeaders: (res, filePath) => {
        if (filePath.endsWith("index.html")) {
          res.setHeader("Cache-Control", "no-cache");
        }
      },
    })
  );

  app.get("*", (_req, res) => {
    res.sendFile(path.join(CLIENT_DIST, "index.html"));
  });
}

// Central error handler so async failures return JSON instead of crashing.
app.use((err, _req, res, _next) => {
  console.error(err);
  res.status(500).json({ error: "internal server error" });
});

export default app;
