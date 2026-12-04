const base = "http://127.0.0.1:4173";
const token = "a".repeat(48);
const created = await fetch(`${base}/api/photos`, {
  method: "POST",
  headers: {
    "content-type": "image/jpeg",
    "x-copy-logo-visible": "yes",
    "x-copy-consent": "yes",
    "x-copy-item": "acrylic-gashapon",
    "x-delete-token": token,
  },
  body: new Uint8Array([0xff, 0xd8, 0xff, 0xd9]),
});
if (created.status !== 201) throw new Error(`upload failed: ${created.status} ${await created.text()}`);
const createdBody = await created.json();
const id = createdBody.photo.id;

const listed = await fetch(`${base}/api/photos`);
const listedBody = await listed.json();
if (!listedBody.photos.some((photo) => photo.id === id && photo.itemLabel === "亚克力扭蛋")) {
  throw new Error("uploaded photo missing from shared gallery list");
}

const image = await fetch(`${base}/api/photos/${encodeURIComponent(id)}`);
if (image.status !== 200 || (await image.arrayBuffer()).byteLength !== 4) throw new Error("image retrieval failed");

const denied = await fetch(`${base}/api/photos/${encodeURIComponent(id)}`, { method: "DELETE", headers: { "x-delete-token": "b".repeat(48) } });
if (denied.status !== 403) throw new Error("wrong deletion token was accepted");

const removed = await fetch(`${base}/api/photos/${encodeURIComponent(id)}`, { method: "DELETE", headers: { "x-delete-token": token } });
if (removed.status !== 200) throw new Error("owner deletion failed");

console.log("Upload, shared listing, image retrieval, protected deletion: passed");
