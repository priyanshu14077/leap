import "server-only";
import { randomUUID } from "node:crypto";
import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import type { S3Client } from "@aws-sdk/client-s3";

/**
 * Private file storage.
 * AWS_ENDPOINT_URL_S3 set: Neon Object Storage (S3-compatible). The bucket is private and
 * objects are only ever served through a route that checks ownership.
 * Unset: files under .data/blobs (local development only).
 *
 * Env: AWS_ACCESS_KEY_ID, AWS_SECRET_ACCESS_KEY, AWS_ENDPOINT_URL_S3, AWS_REGION, and
 * optionally S3_BUCKET (default "uploads").
 */
const BUCKET = process.env.S3_BUCKET || "uploads";
const LOCAL_ROOT = path.join(process.cwd(), ".data", "blobs");

export function storageKind(): "neon" | "local" {
  return process.env.AWS_ENDPOINT_URL_S3 ? "neon" : "local";
}

const g = globalThis as unknown as { __leapS3?: Promise<S3Client> };
function s3(): Promise<S3Client> {
  g.__leapS3 ??= import("@aws-sdk/client-s3").then(
    ({ S3Client }) =>
      new S3Client({
        region: process.env.AWS_REGION,
        endpoint: process.env.AWS_ENDPOINT_URL_S3,
        forcePathStyle: true,
      }),
  );
  return g.__leapS3;
}

function localPath(key: string) {
  const full = path.join(LOCAL_ROOT, key);
  if (!full.startsWith(LOCAL_ROOT + path.sep)) throw new Error("Invalid storage key");
  return full;
}

/** Stores a file under `pathname` plus a random suffix and returns the key to read it back. */
export async function putPrivate(pathname: string, body: Buffer, contentType: string): Promise<string> {
  const ext = path.extname(pathname);
  const key = `${pathname.slice(0, pathname.length - ext.length)}-${randomUUID()}${ext}`;
  if (storageKind() === "neon") {
    const { PutObjectCommand } = await import("@aws-sdk/client-s3");
    await (await s3()).send(new PutObjectCommand({ Bucket: BUCKET, Key: key, Body: body, ContentType: contentType }));
    return key;
  }
  const full = localPath(key);
  await mkdir(path.dirname(full), { recursive: true });
  await writeFile(full, body);
  return key;
}

export async function getPrivate(key: string): Promise<Buffer | null> {
  if (storageKind() === "neon") {
    const { GetObjectCommand, NoSuchKey } = await import("@aws-sdk/client-s3");
    try {
      const res = await (await s3()).send(new GetObjectCommand({ Bucket: BUCKET, Key: key }));
      if (!res.Body) return null;
      return Buffer.from(await res.Body.transformToByteArray());
    } catch (e) {
      if (e instanceof NoSuchKey) return null;
      throw e;
    }
  }
  try {
    return await readFile(localPath(key));
  } catch {
    return null;
  }
}

export async function deletePrivate(keys: string[]): Promise<void> {
  if (keys.length === 0) return;
  if (storageKind() === "neon") {
    const { DeleteObjectCommand } = await import("@aws-sdk/client-s3");
    const client = await s3();
    await Promise.all(keys.map((Key) => client.send(new DeleteObjectCommand({ Bucket: BUCKET, Key }))));
    return;
  }
  await Promise.all(keys.map((k) => rm(localPath(k), { force: true })));
}
