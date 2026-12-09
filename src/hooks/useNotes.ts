import { useCallback, useEffect, useState } from "react";
import { Note, notesApi } from "../api/notes.ts";

export function useNotes() {
  const [notes, setNotes] = useState<Note[]>([]);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [query, setQuery] = useState("");
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async (q: string) => {
    try {
      const result = q.trim()
        ? await notesApi.search(q)
        : await notesApi.list();
      setNotes(result);
      setError(null);
    } catch (e) {
      console.error("load 실패", e);
      setError(String(e));
    }
  }, []);

  useEffect(() => {
    const t = setTimeout(() => load(query), 200);
    return () => clearTimeout(t);
  }, [query, load]);

  const create = async () => {
    const note = await notesApi.create();
    setQuery("");
    await load("");
    setSelectedId(note.id);
  };

  const save = useCallback(
    async (id: number, title: string, content: string) => {
      try {
        await notesApi.update(id, title, content);
        setNotes((prev) =>
          prev.map((n) =>
            n.id === id
              ? { ...n, title, content, updatedAt: Date.now() / 1000 }
              : n,
          ),
        );
        setError(null);
      } catch (e) {
        console.error("저장 실패:", e);
        setError(String(e));
      }
    },
    [],
  );

  const remove = async (id: number) => {
    await notesApi.remove(id);
    if (selectedId === id) setSelectedId(null);
    await load(query);
  };

  const selected = notes.find((n) => n.id === selectedId) ?? null;

  return {
    notes,
    selected,
    selectedId,
    setSelectedId,
    query,
    setQuery,
    create,
    save,
    remove,
    error,
  };
}
