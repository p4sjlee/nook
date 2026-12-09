import type { Note, NotesApi } from "./types";

export const isTauri = "__TAURI_INTERNALS__" in window;

const SERVER_KEY = "nook:server";
const TOKEN_KEY = "nook:token";

function defaultServer() {
  if (import.meta.env.VITE_API_URL)
    return import.meta.env.VITE_API_URL as string;
  // 앱이나 vite dev는 화면 출처가 서버와 다르므로 절대 주소가 필요
  if (isTauri || import.meta.env.DEV) return "http://127.0.0.1:3000";
  return ""; // 서버가 화면을 함께 서빙하는 웹: 같은 출처
}

export const getServer = () =>
  localStorage.getItem(SERVER_KEY) ?? defaultServer();
export const getToken = () => localStorage.getItem(TOKEN_KEY) ?? "";
export const saveConnection = (server: string, token: string) => {
  localStorage.setItem(SERVER_KEY, server.trim().replace(/\/+$/, ""));
  localStorage.setItem(TOKEN_KEY, token);
};

export class UnauthorizedError extends Error {
  constructor() {
    super("인증에 실패했습니다");
  }
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${getServer()}${path}`, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${getToken()}`,
    },
  });
  if (res.status === 401) throw new UnauthorizedError();
  if (!res.ok) throw new Error(await res.text());
  return res.status === 204 ? (undefined as T) : res.json();
}

export const httpApi: NotesApi = {
  create: () => request<Note>("/api/notes", { method: "POST" }),
  list: () => request<Note[]>("/api/notes"),
  update: (id, title, content) =>
    request<void>(`/api/notes/${id}`, {
      method: "PUT",
      body: JSON.stringify({ title, content }),
    }),
  remove: (id) => request<void>(`/api/notes/${id}`, { method: "DELETE" }),
  search: (q) => request<Note[]>(`/api/search?q=${encodeURIComponent(q)}`),
};
