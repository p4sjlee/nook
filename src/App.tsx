import "./App.css";
import Sidebar from "./components/Sidebar";
import Editor from "./components/Editor";
import { useNotes } from "./hooks/useNotes";

export default function App() {
  const {
    notes,
    selected,Z
    selectedId,
    setSelectedId,
    query,
    setQuery,
    create,
    save,
    remove,
    error,
  } = useNotes();

  return (
    <div className="flex h-screen bg-white text-stone-800">
      <Sidebar
        notes={notes}
        selectedId={selectedId}
        query={query}
        onQuery={setQuery}
        onSelect={setSelectedId}
        onCreate={create}
        onDelete={remove}
      />
      <main className="flex min-w-0 flex-1">
        {selected ? (
          <Editor key={selected.id} note={selected} onSave={save} />
        ) : (
          <div className="flex flex-1 items-center justify-center text-stone-400">
            {error ?? "노트를 선택하거나 새로 만들어 보세요"}
          </div>
        )}
      </main>
    </div>
  );
}
