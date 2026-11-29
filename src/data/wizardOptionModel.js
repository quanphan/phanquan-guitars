const GLB_PATH = /\.glb(\?.*)?$/i;
const GLTF_MAGIC = "glTF";
export const GLB_MAX_BYTES = 50 * 1024 * 1024;
export const GLB_UPLOAD_MIME = "model/gltf-binary";
export const GLB_UPLOAD_FALLBACK_MIME = "application/octet-stream";
export const GLB_UPLOAD_TIMEOUT_MS = 120000;
export const GLB_UPLOAD_SCOPES = ["models", "categories"];

function attributesOf(option) {
  return option?.attributes && typeof option.attributes === "object" && !Array.isArray(option.attributes)
    ? option.attributes
    : {};
}

export function isGlbPath(value) {
  return typeof value === "string" && GLB_PATH.test(value.trim());
}

export function storedFileName(path) {
  if (typeof path !== "string") return "";
  const trimmed = path.trim().split("?")[0].split("#")[0];
  if (!trimmed) return "";
  const parts = trimmed.split("/").filter(Boolean);
  return parts[parts.length - 1] || "";
}

export function wizardOptionModel3DUrl(option) {
  if (!option || typeof option !== "object") return "";
  const attributes = attributesOf(option);
  for (const value of [
    option.model3DUrl,
    option.modelPath,
    option.modelGlb,
    attributes.model3DUrl,
    attributes.modelPath,
    attributes.modelGlb,
  ]) {
    if (isGlbPath(value)) return value.trim();
  }
  return "";
}

export function looksLikeGlbFileName(file) {
  if (!(file instanceof File)) return false;
  return file.name.trim().toLowerCase().endsWith(".glb");
}

export function glbUploadFileName(file) {
  if (!(file instanceof File)) return "model.glb";
  const trimmed = file.name.trim() || "model";
  return trimmed.toLowerCase().endsWith(".glb") ? trimmed : `${trimmed.replace(/\.[^.]+$/, "")}.glb`;
}

export function asGlbUploadFile(file, mime = "keep") {
  if (!(file instanceof File)) return file;
  const name = glbUploadFileName(file);
  if (mime === "keep" || mime == null) {
    if (name === file.name) return file;
    return new File([file], name, { type: file.type, lastModified: file.lastModified });
  }
  if (name === file.name && file.type === mime) return file;
  return new File([file], name, {
    type: mime,
    lastModified: file.lastModified,
  });
}

export async function fileHasGlbMagic(file) {
  if (!(file instanceof File) || file.size < 4) return false;
  const bytes = new Uint8Array(await file.slice(0, 4).arrayBuffer());
  return String.fromCharCode(...bytes) === GLTF_MAGIC;
}

async function looksLikeJsonGltf(file) {
  if (!(file instanceof File) || file.size < 8) return false;
  const text = new TextDecoder().decode(await file.slice(0, 96).arrayBuffer()).trimStart();
  return text.startsWith("{") && /"asset"/i.test(text);
}

export async function validateGlbFile(file) {
  if (!(file instanceof File)) return { ok: false, code: "INVALID_GLB" };
  if (!looksLikeGlbFileName(file) && file.type !== GLB_UPLOAD_MIME) {
    return { ok: false, code: "INVALID_GLB" };
  }
  if (file.size > GLB_MAX_BYTES) return { ok: false, code: "PAYLOAD_TOO_LARGE" };
  if (await fileHasGlbMagic(file)) return { ok: true, code: null };
  if (await looksLikeJsonGltf(file)) return { ok: false, code: "GLB_NOT_BINARY" };
  return { ok: false, code: "INVALID_GLB" };
}

export function nextGlbUploadRetry(current, result) {
  const scope = current?.scope || "categories";
  const mime = current?.mime || "keep";
  const status = result?.status || 0;
  const blob = `${result?.payload?.error?.code || ""} ${result?.payload?.error?.message || ""}`;
  if (status === 413) return null;
  const mimeRejected =
    status === 415 ||
    /unsupported.?media|mimetype|mime type|file type|invalid type|image\/|jpeg|png|webp|gif|heic/i.test(
      blob,
    );
  const scopeRejected =
    status === 404 ||
    /unknown.?scope|invalid.?scope|\bscope\b/i.test(blob) ||
    ((status === 400 || status === 422) && !mimeRejected);

  if (mimeRejected && mime !== GLB_UPLOAD_FALLBACK_MIME) {
    return { scope, mime: GLB_UPLOAD_FALLBACK_MIME };
  }
  if (scopeRejected && scope === "models") {
    return { scope: "categories", mime };
  }
  if (scopeRejected && scope === "categories") {
    return { scope: "pages", mime };
  }
  return null;
}

export function attributesWithModel3DUrl(attributes, model3DUrl) {
  const next = attributes && typeof attributes === "object" && !Array.isArray(attributes)
    ? { ...attributes }
    : {};
  next.model3DUrl = typeof model3DUrl === "string" ? model3DUrl.trim() : "";
  return next;
}
