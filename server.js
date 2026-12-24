import express from "express";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const app = express();
const PORT = process.env.PORT || 3000;

// الملفات تُقرأ من مجلد public إن وُجد، وإلا من نفس مجلد server.js
const dir = path.dirname(fileURLToPath(import.meta.url));
const root = fs.existsSync(path.join(dir, "public", "index.html"))
  ? path.join(dir, "public")
  : dir;

const send = file => (req, res) => res.sendFile(path.join(root, file));
app.get(["/", "/index.html"], send("index.html"));
app.get("/style.css", send("style.css"));
app.get("/app.js", send("app.js"));

app.listen(PORT, () => console.log(`History Challenge running on port ${PORT}`));
