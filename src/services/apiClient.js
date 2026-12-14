import { apiUrl } from "../config/api.js";

const REQUEST_TIMEOUT_MS = 15000;

async function send(path, { method, headers, body, timeoutMs = REQUEST_TIMEOUT_MS }) {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const response = await fetch(apiUrl(path), {
      method,
      headers,
      body,
      signal: controller.signal,
    });
    const text = await response.text();
    let payload = null;
    if (text) {
      try {
        payload = JSON.parse(text);
      } catch {
        payload = null;
      }
    }
    return {
      ok: response.ok,
      status: response.status,
      payload,
      network: false,
    };
  } catch (error) {
    return {
      ok: false,
      status: 0,
      payload: null,
      network: true,
      aborted: error?.name === "AbortError",
    };
  } finally {
    clearTimeout(timeoutId);
  }
}

export async function requestJson(path, { method = "GET", body, token, headers: extraHeaders, timeoutMs } = {}) {
  const headers = { Accept: "application/json", ...(extraHeaders || {}) };
  if (body !== undefined) {
    headers["Content-Type"] = "application/json";
  }
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }
  return send(path, {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
    timeoutMs,
  });
}

export async function requestForm(path, { method = "POST", formData, token, timeoutMs } = {}) {
  const headers = { Accept: "application/json" };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }
  return send(path, { method, headers, body: formData, timeoutMs });
}
