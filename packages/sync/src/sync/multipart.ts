import type { FileUpload } from "./kind-types";

/**
 * A multipart/form-data body with one file, built here rather than by the platform's
 * FormData so its boundary is made from the change id: sent again after a lost answer, it
 * is byte for byte the same request, which the server's Idempotency-Key check needs.
 */
export function multipartBody(
  changeId: string,
  file: FileUpload,
  bytes: Uint8Array,
): { body: Uint8Array; contentType: string } {
  const boundary = `jalada-${changeId.replace(/[^A-Za-z0-9-]/g, "")}`;
  const quoted = (text: string) => text.replace(/["\\\r\n]/g, "_");
  const encoder = new TextEncoder();
  const head = encoder.encode(
    `--${boundary}\r\n` +
      `Content-Disposition: form-data; name="${quoted(file.field)}"; filename="${quoted(file.name)}"\r\n` +
      `Content-Type: ${file.type}\r\n\r\n`,
  );
  const tail = encoder.encode(`\r\n--${boundary}--\r\n`);
  const body = new Uint8Array(head.length + bytes.length + tail.length);
  body.set(head, 0);
  body.set(bytes, head.length);
  body.set(tail, head.length + bytes.length);
  return { body, contentType: `multipart/form-data; boundary=${boundary}` };
}
