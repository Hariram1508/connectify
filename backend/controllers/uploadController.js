import crypto from "crypto";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
export const UPLOADS_DIR = path.resolve(__dirname, "../uploads");

if (!fs.existsSync(UPLOADS_DIR)) {
  fs.mkdirSync(UPLOADS_DIR, { recursive: true });
}

const MIME_EXT_MAP = {
  "image/jpeg": ".jpg",
  "image/png": ".png",
  "image/gif": ".gif",
  "image/webp": ".webp",
  "audio/webm": ".webm",
  "audio/ogg": ".ogg",
  "audio/mp4": ".m4a",
  "audio/mpeg": ".mp3",
  "audio/wav": ".wav",
  "application/pdf": ".pdf",
  "text/plain": ".txt",
  "application/zip": ".zip",
  "application/msword": ".doc",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document": ".docx",
  "application/vnd.ms-excel": ".xls",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet": ".xlsx"
};

const MAX_BYTES = 10 * 1024 * 1024; // 10 MB

export async function uploadFile(req, res) {
  try {
    const { dataUrl, fileName = "file", mimeType = "" } = req.body || {};
    if (!dataUrl || typeof dataUrl !== "string") {
      return res.status(400).json({ message: "No file data provided" });
    }

    const match = dataUrl.match(/^data:([^;]+);base64,(.+)$/);
    if (!match) {
      return res.status(400).json({ message: "Invalid file encoding" });
    }

    const detectedMime = (mimeType || match[1]).split(";")[0].toLowerCase().trim();
    const base64Data = match[2];
    const buffer = Buffer.from(base64Data, "base64");

    if (buffer.length > MAX_BYTES) {
      return res.status(413).json({ message: "File size must be under 10 MB" });
    }

    const safeExt =
      MIME_EXT_MAP[detectedMime] ||
      path.extname(fileName).replace(/[^a-zA-Z0-9.]/g, "").slice(0, 8) ||
      ".bin";

    // Block executable extensions for safety
    const blocked = new Set([".exe", ".bat", ".cmd", ".sh", ".js", ".html", ".htm", ".svg", ".php"]);
    const finalExt = blocked.has(safeExt.toLowerCase()) ? ".bin" : safeExt.toLowerCase();

    const storedName = `${Date.now()}-${crypto.randomBytes(6).toString("hex")}${finalExt}`;
    fs.writeFileSync(path.join(UPLOADS_DIR, storedName), buffer);

    let type = "file";
    if (detectedMime.startsWith("image/")) type = "image";
    else if (detectedMime.startsWith("audio/")) type = "audio";

    const cleanOriginalName = path.basename(fileName).replace(/[^\w.\- ]/g, "_").slice(0, 120) || storedName;
    const url = `${req.protocol}://${req.get("host")}/uploads/${storedName}`;

    res.status(201).json({
      url,
      type,
      name: cleanOriginalName,
      mimeType: detectedMime,
      size: buffer.length
    });
  } catch (error) {
    res.status(500).json({ message: "File upload failed", error: error.message });
  }
}
