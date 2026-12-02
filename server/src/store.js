import { promises as fs } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { Redis } from "@upstash/redis";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

// Local development / self-hosting: a JSON file.
// Vercel: connect Upstash Redis (Vercel Marketplace) and these env vars appear.
const DATA_DIR = process.env.DATA_DIR
  ? path.resolve(process.env.DATA_DIR)
  : path.resolve(__dirname, "..", "data");
const DATA_FILE = path.join(DATA_DIR, "tasks.json");

const TASKS_KEY = "task-manager:tasks";

const redisUrl =
  process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL;
const redisToken =
  process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN;

const redis =
  redisUrl && redisToken ? new Redis({ url: redisUrl, token: redisToken }) : null;

async function readAll() {
  if (redis) {
    return (await redis.get(TASKS_KEY)) ?? [];
  }
  if (process.env.VERCEL) {
    throw new Error(
      "No database configured. Connect Upstash Redis to this Vercel project so UPSTASH_REDIS_REST_URL and UPSTASH_REDIS_REST_TOKEN are set."
    );
  }
  try {
    const raw = await fs.readFile(DATA_FILE, "utf8");
    return JSON.parse(raw);
  } catch (err) {
    if (err.code === "ENOENT") return [];
    throw err;
  }
}

// Write to a temp file then rename, so a crash mid-write cannot corrupt tasks.json.
async function writeAll(tasks) {
  if (redis) {
    await redis.set(TASKS_KEY, tasks);
    return;
  }
  await fs.mkdir(DATA_DIR, { recursive: true });
  const tmp = `${DATA_FILE}.${process.pid}.tmp`;
  await fs.writeFile(tmp, JSON.stringify(tasks, null, 2), "utf8");
  await fs.rename(tmp, DATA_FILE);
}

export const store = {
  usingRedis: Boolean(redis),

  list: () => readAll(),

  async create(title) {
    const tasks = await readAll();
    const task = {
      id: crypto.randomUUID(),
      title,
      completed: false,
      createdAt: new Date().toISOString(),
    };
    tasks.push(task);
    await writeAll(tasks);
    return task;
  },

  async update(id, changes) {
    const tasks = await readAll();
    const task = tasks.find((t) => t.id === id);
    if (!task) return undefined;
    if (typeof changes.title === "string") task.title = changes.title;
    if (typeof changes.completed === "boolean") task.completed = changes.completed;
    await writeAll(tasks);
    return task;
  },

  async remove(id) {
    const tasks = await readAll();
    const next = tasks.filter((t) => t.id !== id);
    if (next.length === tasks.length) return false;
    await writeAll(next);
    return true;
  },
};
