import "server-only";
import fs from "node:fs/promises";
import path from "node:path";
import { randomUUID } from "node:crypto";
import { env, features, isProduction } from "@/lib/env";
import { supabaseAdmin } from "@/lib/db/supabase-store";

/**
 * Private file storage. Supabase Storage (private bucket, short-lived signed
 * URLs) in production; a local folder outside /public in development.
 * Callers MUST authorize before calling signedDownload().
 */

export const ALLOWED_TYPES: Record<string, { ext: string[]; magic?: number[] }> = {
  "application/pdf": { ext: [".pdf"], magic: [0x25, 0x50, 0x44, 0x46] },
  "image/png": { ext: [".png"], magic: [0x89, 0x50, 0x4e, 0x47] },
  "image/jpeg": { ext: [".jpg", ".jpeg"], magic: [0xff, 0xd8, 0xff] },
  "image/webp": { ext: [".webp"] },
  "text/plain": { ext: [".txt", ".md"] },
  "text/csv": { ext: [".csv"] },
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document": { ext: [".docx"], magic: [0x50, 0x4b] },
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet": { ext: [".xlsx"], magic: [0x50, 0x4b] },
  "application/vnd.openxmlformats-officedocument.presentationml.presentation": { ext: [".pptx"], magic: [0x50, 0x4b] },
  "application/zip": { ext: [".zip"], magic: [0x50, 0x4b] },
};

export class FileRejected extends Error {}

export function safeFileName(name: string) {
  const base = path.basename(name).replace(/[^\w.\- ]+/g, "_").slice(0, 120);
  return base || "file";
}

export async function validateFile(file: File, opts: { allowZip?: boolean; maxBytes?: number } = {}) {
  const max = opts.maxBytes ?? env.uploads.maxBytes;
  if (file.size <= 0) throw new FileRejected("The file is empty.");
  if (file.size > max) throw new FileRejected(`Files must be under ${Math.round(max / 1024 / 1024)} MB.`);
  const rule = ALLOWED_TYPES[file.type];
  if (!rule || (file.type === "application/zip" && !opts.allowZip)) throw new FileRejected("This file type is not allowed.");
  const ext = path.extname(file.name).toLowerCase();
  if (!rule.ext.includes(ext)) throw new FileRejected("The file extension does not match its type.");
  const buf = Buffer.from(await file.arrayBuffer());
  if (rule.magic && !rule.magic.every((b, i) => buf[i] === b)) throw new FileRejected("The file contents do not match its type.");
  return buf;
}

const devRoot = () => path.join(process.cwd(), env.dataDir, "files");

export async function putFile(prefix: string, fileName: string, data: Buffer, contentType: string) {
  const key = `${prefix}/${randomUUID()}-${safeFileName(fileName)}`;
  if (features.supabase) {
    const { error } = await supabaseAdmin().storage.from(env.supabase.storageBucket).upload(key, data, { contentType, upsert: false });
    if (error) throw new Error(`Upload failed: ${error.message}`);
  } else if (!isProduction) {
    const full = path.join(devRoot(), key);
    await fs.mkdir(path.dirname(full), { recursive: true });
    await fs.writeFile(full, data);
  } else throw new Error("File storage is not configured");
  return key;
}

/** Returns a short-lived URL (Supabase) or the raw bytes (dev) for an already-authorized request. */
export async function readForDownload(key: string, fileName: string): Promise<{ redirect: string } | { bytes: Buffer }> {
  if (features.supabase) {
    const { data, error } = await supabaseAdmin().storage.from(env.supabase.storageBucket).createSignedUrl(key, 60, { download: fileName });
    if (error || !data) throw new Error("Could not create download link");
    return { redirect: data.signedUrl };
  }
  if (isProduction) throw new Error("File storage is not configured");
  const full = path.resolve(devRoot(), key);
  if (!full.startsWith(path.resolve(devRoot()))) throw new Error("Invalid path");
  return { bytes: await fs.readFile(full) };
}
