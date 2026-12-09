import { useState } from "react";
import ReactMarkdown from "react-markdown";
import { Note } from "../api/notes";
import { formatDate } from "../utils/date";
import { useDebouncedCallback } from "../hooks/useDebouncedCallback";

interface Props {
  note: Note;
  onSave: (id: number, title: string, content: string) => Promise<void>;
}

type SaveStatus = "saved" | "saving" | "failed";

const STATUS_STYLE: Record<SaveStatus, { label: string; className: string }> = {
  saved: { label: "저장됨", className: "bg-green-100 text-green-700" },
  saving: { label: "저장 중...", className: "bg-amber-100 text-amber-700" },
  failed: { label: "저장 실패", className: "bg-red-100 text-red-700" },
};

function StatusBadge({ status }: { status: SaveStatus }) {
  const { label, className } = STATUS_STYLE[status];
  return (
    <span
      className={`self-end w-fit rounded-full px-2.5 py-0.5 text-xs font-medium ${className}`}
    >
      {label}
    </span>
  );
}

export default function Editor({ note, onSave }: Props) {
  // App에서 key={note.id}로 마운트하므로 초기값만 넣으면 됩니다
  const [title, setTitle] = useState(note.title);
  const [content, setContent] = useState(note.content);
  const [saving, setSaving] = useState(false);
  const [failed, setFailed] = useState(false);

  const { run: debouncedSave } = useDebouncedCallback(
    async (t: string, c: string) => {
      setSaving(true);
      try {
        await onSave(note.id, t, c);
        setFailed(false);
      } catch (e) {
        console.error("저장 실패", e);
        setFailed(true);
      } finally {
        setSaving(false);
      }
    },
    500,
  );

  const change = (t: string, c: string) => {
    setTitle(t);
    setContent(c);
    debouncedSave(t, c);
  };

  const status: SaveStatus = failed ? "failed" : saving ? "saving" : "saved";

  return (
    <div className="flex min-w-0 flex-1 flex-col">
      <div className="flex items-center border-b border-stone-200 px-4 py-2">
        <input
          value={title}
          onChange={(e) => change(e.target.value, content)}
          placeholder="제목"
          className="flex-1 bg-transparent text-lg font-semibold outline-none"
        />
        <div className="flex item-center gap-4 text-xs text-stone-400">
          <span> {formatDate(note.createdAt)}에 생성</span>
          <StatusBadge status={status} />
        </div>
      </div>

      <div className="grid min-h-0 flex-1 grid-cols-2 divide-x divide-stone-200">
        <textarea
          value={content}
          onChange={(e) => change(title, e.target.value)}
          placeholder="마크다운으로 작성해 보세요..."
          className="resize-none bg-white p-4 font-mono text-sm leading-relaxed outline-none"
        />
        <div className="prose prose-stone max-w-none overflow-y-auto p-4">
          <ReactMarkdown>{content}</ReactMarkdown>
        </div>
      </div>
    </div>
  );
}
