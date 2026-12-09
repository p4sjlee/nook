import { invoke } from "@tauri-apps/api/core";
import type { Note, NotesApi } from "./types";

export const tauriApi: NotesApi = {
  create: () => invoke<Note>("create_note"),
  list: () => invoke<Note[]>("list_notes"),
  update: (id, title, content) =>
    invoke<void>("update_note", { id, title, content }),
  remove: (id) => invoke<void>("delete_note", { id }),
  search: (query) => invoke<Note[]>("search_notes", { query }),
};
