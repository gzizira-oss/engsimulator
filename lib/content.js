// everything the editing dashboard can change: reading it and checking it
const fs = require("fs"), path = require("path");
const ROOT = path.join(__dirname, "..");
const json = f => JSON.parse(fs.readFileSync(path.join(ROOT, f), "utf8"));
const text = v => String(v == null ? "" : v).trim();

// "/uploads/photo.png" as saved by the dashboard -> "uploads/photo.png", or "" when empty
function imagePath(value, where) {
  const p = text(value).replace(/^\/+/, "");
  if (!p) return "";
  if (!/^uploads\/[^\\]+\.(png|jpe?g|webp|gif)$/i.test(p) || p.split("/").includes("..")) throw new Error(`${where}: "${value}" must be a PNG, JPG, WebP or GIF file from the uploads folder`);
  if (!fs.existsSync(path.join(ROOT, "content", p))) throw new Error(`${where}: image "${value}" does not exist`);
  return p;
}

// per-tool changes to lay over the built-in catalogue; empty fields change nothing
function overrides(texts, images) {
  const all = {};
  for (const [id, t] of Object.entries(texts)) {
    const o = {};
    if (text(t.description)) o.desc = text(t.description);
    if (text(t.details)) o.details = text(t.details);
    const image = imagePath(t.image, "content/tools/" + id + ".json");
    if (images && image) { o.image = encodeURI(image); o.imageAlt = text(t.imageAlt); }
    if (Object.keys(o).length) all[id] = o;
  }
  return all;
}

function settings() {
  const s = json("content/site.json"), out = {};
  for (const k of ["heroText", "homeHeading", "homeText", "contactEmail", "heroImageAlt"]) out[k] = text(s[k]);
  for (const k of ["heroImage", "shareImage"]) out[k] = encodeURI(imagePath(s[k], "content/site.json " + k));
  if (out.contactEmail && !/^[^\s@<>"]+@[^\s@<>"]+\.[^\s@<>"]+$/.test(out.contactEmail)) throw new Error("content/site.json: contact email is not a valid address");
  return out;
}

function pages() {
  const list = json("content/pages.json"), seen = new Set(["index", "404"]);
  for (const p of list) {
    if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(p.id || "")) throw new Error(`content/pages.json: page address "${p.id}" may only use small letters, digits and hyphens`);
    if (seen.has(p.id)) throw new Error("content/pages.json: page address used twice or reserved: " + p.id);
    seen.add(p.id);
    if (!text(p.title)) throw new Error("content/pages.json: page without a title: " + p.id);
  }
  return list;
}
module.exports = { imagePath, overrides, settings, pages };
