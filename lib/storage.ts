import "server-only";
import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import path from "node:path";

/**
 * Private file storage. BLOB_READ_WRITE_TOKEN set: Vercel Blob with private access.
 * Unset: files under .data/blobs (local development only). Files are only ever served
 * through a route that checks ownership.
 */
const LOCAL_ROOT = path.join(process.cwd(), ".data", "blobs");

function localPath(pathname: string) {
  const full = path.join(LOCAL_ROOT, pathname);
  if (!full.startsWith(LOCAL_ROOT + path.sep)) throw new Error("Invalid blob path");
  return full;
}

export async function putPrivate(pathname: string, body: Buffer, contentType: string): Promise<string> {
  if (process.env.BLOB_READ_WRITE_TOKEN) {
    const { put } = await import("@vercel/blob");
    const res = await put(pathname, body, { access: "private", contentType, addRandomSuffix: true });
    return res.pathname;
  }
  const full = localPath(pathname);
  await mkdir(path.dirname(full), { recursive: true });
  await writeFile(full, body);
  return pathname;
}

export async function getPrivate(pathname: string): Promise<Buffer | null> {
  if (process.env.BLOB_READ_WRITE_TOKEN) {
    const { get } = await import("@vercel/blob");
    const res = await get(pathname, { access: "private" });
    if (!res || res.statusCode !== 200 || !res.stream) return null;
    return Buffer.from(await new Response(res.stream).arrayBuffer());
  }
  try {
    return await readFile(localPath(pathname));
  } catch {
    return null;
  }
}

export async function deletePrivate(pathnames: string[]): Promise<void> {
  if (pathnames.length === 0) return;
  if (process.env.BLOB_READ_WRITE_TOKEN) {
    const { del } = await import("@vercel/blob");
    await del(pathnames);
    return;
  }
  await Promise.all(pathnames.map((p) => rm(localPath(p), { force: true })));
}
