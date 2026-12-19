"use client";

const WORKSPACE_ID_STORAGE = "lapse_workspace_id";

function generateWorkspaceId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return `ws_${crypto.randomUUID().replace(/-/g, "")}`;
  }
  const bytes = new Uint8Array(16);
  if (typeof crypto !== "undefined" && crypto.getRandomValues) {
    crypto.getRandomValues(bytes);
  } else {
    for (let i = 0; i < bytes.length; i += 1) {
      bytes[i] = Math.floor(Math.random() * 256);
    }
  }
  const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
  return `ws_${hex}`;
}

export function getOrCreateWorkspaceId(): string {
  if (typeof window === "undefined") return "";
  let id = window.localStorage.getItem(WORKSPACE_ID_STORAGE);
  if (!id || !/^[A-Za-z0-9_-]{8,128}$/.test(id)) {
    id = generateWorkspaceId();
    window.localStorage.setItem(WORKSPACE_ID_STORAGE, id);
  }
  return id;
}

export function resetWorkspaceId(): string {
  if (typeof window === "undefined") return "";
  const id = generateWorkspaceId();
  window.localStorage.setItem(WORKSPACE_ID_STORAGE, id);
  return id;
}
