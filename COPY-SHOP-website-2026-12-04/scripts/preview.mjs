import http from "node:http";
import worker from "../dist/server/index.js";

const objects = new Map();
const bucket = {
  async list() { return { objects: [...objects.entries()].map(([key, value]) => ({ key, uploaded: value.uploaded, customMetadata: value.customMetadata })) }; },
  async put(key, bytes, options = {}) { objects.set(key, { bytes: new Uint8Array(bytes), uploaded: new Date(), customMetadata: options.customMetadata || {}, httpMetadata: options.httpMetadata || {} }); },
  async get(key) { const value = objects.get(key); if (!value) return null; return { body: value.bytes, httpEtag: '"preview"', writeHttpMetadata(headers) { if (value.httpMetadata.contentType) headers.set("content-type", value.httpMetadata.contentType); }, customMetadata: value.customMetadata }; },
  async head(key) { const value = objects.get(key); return value ? { customMetadata: value.customMetadata } : null; },
  async delete(key) { objects.delete(key); },
};

const server = http.createServer(async (req, res) => {
  const chunks = [];
  for await (const chunk of req) chunks.push(chunk);
  const body = chunks.length ? Buffer.concat(chunks) : undefined;
  const request = new Request(`http://127.0.0.1:4173${req.url}`, { method: req.method, headers: req.headers, body, duplex: body ? "half" : undefined });
  const response = await worker.fetch(request, { BUCKET: bucket });
  res.writeHead(response.status, Object.fromEntries(response.headers));
  res.end(Buffer.from(await response.arrayBuffer()));
});

server.listen(4173, "127.0.0.1", () => console.log("COPY SHOP preview: http://127.0.0.1:4173"));
