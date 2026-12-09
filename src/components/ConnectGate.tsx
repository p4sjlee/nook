import { ReactNode, useCallback, useEffect, useState } from "react";
import {
  getServer,
  getToken,
  httpApi,
  isTauri,
  saveConnection,
  UnauthorizedError,
} from "../api/httpApi";

type State = "checking" | "ok" | "auth" | "offline";

export default function ConnectGate({ children }: { children: ReactNode }) {
  const [state, setState] = useState<State>("checking");
  const [server, setServer] = useState(getServer());
  const [token, setToken] = useState(getToken());

  const check = useCallback(async () => {
    setState("checking");
    try {
      await httpApi.list();
      setState("ok");
    } catch (e) {
      setState(e instanceof UnauthorizedError ? "auth" : "offline");
    }
  }, []);

  useEffect(() => {
    check();
  }, [check]);

  if (state === "ok") return <>{children}</>;
  if (state === "checking") {
    return (
      <div className="flex h-screen items-center justify-center text-stone-400">
        서버에 연결 중...
      </div>
    );
  }

  const submit = () => {
    saveConnection(server, token);
    check();
  };

  return (
    <div className="flex h-screen items-center justify-center bg-stone-50">
      <div className="w-80 rounded-xl border border-stone-200 bg-white p-6 shadow-sm">
        <h1 className="mb-1 text-xl font-semibold text-stone-800">Nook</h1>
        <p
          className={`mb-4 text-sm ${state === "auth" ? "text-red-600" : "text-amber-700"}`}
        >
          {state === "auth"
            ? "토큰이 올바르지 않습니다."
            : "서버에 연결할 수 없습니다. 주소를 확인하세요."}
        </p>

        {/* 웹은 같은 출처 서버를 쓰므로 주소 입력은 앱에서만 */}
        {isTauri && (
          <input
            value={server}
            onChange={(e) => setServer(e.target.value)}
            placeholder="https://notes.example.com"
            className="mb-2 w-full rounded-md border border-stone-300 px-3 py-1.5 text-sm outline-none focus:border-amber-500"
          />
        )}
        <input
          type="password"
          value={token}
          onChange={(e) => setToken(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && submit()}
          placeholder="접속 토큰"
          className="mb-3 w-full rounded-md border border-stone-300 px-3 py-1.5 text-sm outline-none focus:border-amber-500"
        />
        <button
          onClick={submit}
          className="w-full rounded-md bg-amber-500 py-1.5 text-sm font-medium text-white hover:bg-amber-600"
        >
          연결
        </button>
      </div>
    </div>
  );
}
