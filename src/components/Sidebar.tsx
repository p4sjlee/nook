import { Note } from "../api/notes";
import { formatDate } from "../utils/date";

interface Props {
  notes: Note[];
  selectedId: number | null;
  query: string;
  onQuery: (q: string) => void;
  onSelect: (id: number) => void;
  onCreate: () => void;
  onDelete: (id: number) => void;
}

const preview = (s: string) =>
  s
    .replace(/[#*`>\-\n]/g, " ")
    .trim()
    .slice(0, 60);

export default function Sidebar({
  notes,
  selectedId,
  query,
  onQuery,
  onSelect,
  onCreate,
  onDelete,
}: Props) {
  return (
    <aside className="flex w-72 shrink-0 flex-col border-r border-stone-200 bg-stone-50">
      <div className="flex items-center gap-2 p-3">
        <input
          value={query}
          onChange={(e) => onQuery(e.target.value)}
          placeholder="검색..."
          className="min-w-0 flex-1 rounded-md border border-stone-300 bg-white px-3 py-1.5 text-sm outline-none focus:border-amber-500"
        />
        <button
          onClick={onCreate}
          title="새 노트"
          className="rounded-md bg-amber-500 px-3 py-1.5 text-sm font-medium text-white hover:bg-amber-600"
        >
          +
        </button>
      </div>

      <ul className="flex-1 overflow-y-auto">
        {notes.length === 0 && (
          <li className="p-4 text-center text-sm text-stone-400">
            {query ? "검색 결과가 없습니다" : "노트가 없습니다"}
          </li>
        )}
        {notes.map((n) => (
          <li
            key={n.id}
            onClick={() => onSelect(n.id)}
            className={`group cursor-pointer border-b border-stone-100 px-3 py-2.5 ${
              n.id === selectedId ? "bg-amber-100" : "hover:bg-stone-100"
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="truncate text-sm font-medium text-stone-800">
                {n.title || "제목 없음"}
              </span>
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  onDelete(n.id);
                }}
                className="hidden text-stone-400 hover:text-red-500 group-hover:block"
                title="삭제"
              >
                ✕
              </button>
            </div>
            <p className="mt-0.5 truncate text-xs text-stone-500">
              {preview(n.content) || "내용 없음"}
            </p>
            <p className="mt-0.5 text-right text-[11px] text-stone-400">
              {formatDate(n.createdAt)}
            </p>
          </li>
        ))}
      </ul>
    </aside>
  );
}
