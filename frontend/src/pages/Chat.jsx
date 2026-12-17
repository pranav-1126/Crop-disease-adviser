import { useEffect, useRef, useState } from "react";
import { sendChat } from "../services/api.js";

const SUGGESTIONS = [
  "What are the symptoms of tomato late blight?",
  "How can I prevent potato early blight?",
  "What is causing yellow spots on tomato leaves?",
  "टमाटर में लेट ब्लाइट का इलाज क्या है?",
  "Tomato disease ko kaise prevent kare?",
  "टोमॅटोच्या रोगापासून बचाव कसा करावा?",
];

export default function Chat() {
  const [msgs, setMsgs] = useState([]);
  const [text, setText] = useState("");
  const [loading, setLoading] = useState(false);
  const end = useRef(null);
  useEffect(() => { end.current?.scrollIntoView({ behavior: "smooth" }); }, [msgs, loading]);

  const send = async (q) => {
    const message = (q ?? text).trim();
    if (!message || loading) return;
    setText(""); setMsgs((m) => [...m, { role: "user", text: message }]); setLoading(true);
    try {
      const r = await sendChat(message);
      setMsgs((m) => [...m, { role: "bot", text: r.answer, sources: r.sources, rag: r.used_rag }]);
    } catch (e) {
      setMsgs((m) => [...m, { role: "bot", text: e.message, error: true }]);
    } finally { setLoading(false); }
  };

  return (
    <div className="mx-auto flex max-w-3xl flex-col rounded-2xl bg-white shadow-sm" style={{ minHeight: "70vh" }}>
      <div className="flex items-start justify-between border-b border-green-100 p-5">
        <div>
          <h1 className="text-xl font-bold text-green-800">🌱 AI Crop Disease Assistant</h1>
          <p className="text-sm text-gray-500">Ask about crop diseases, symptoms, treatment and prevention.</p>
        </div>
        {msgs.length > 0 && <button onClick={() => setMsgs([])} className="text-sm text-gray-500 hover:text-red-600">Clear</button>}
      </div>

      <div className="flex-1 space-y-3 overflow-y-auto p-5" style={{ maxHeight: "55vh" }}>
        {msgs.length === 0 && (
          <div className="flex flex-wrap gap-2">
            {SUGGESTIONS.map((s) => (
              <button key={s} onClick={() => send(s)} className="rounded-full border border-green-200 bg-green-50 px-3 py-1.5 text-left text-sm hover:bg-green-100">{s}</button>
            ))}
          </div>
        )}
        {msgs.map((m, i) => (
          <div key={i} className={`flex ${m.role === "user" ? "justify-end" : "justify-start"}`}>
            <div className={`max-w-[85%] whitespace-pre-wrap rounded-2xl px-4 py-2.5 text-sm leading-relaxed ${
              m.role === "user" ? "bg-green-600 text-white" : m.error ? "bg-red-50 text-red-700" : "bg-green-50"}`}>
              {m.text}
              {m.role === "bot" && !m.error && (m.rag ? (
                <details className="mt-2 text-xs text-gray-500">
                  <summary className="cursor-pointer">Sources</summary>
                  <p className="mt-1">Based on:</p>
                  <ul className="list-disc pl-5">{m.sources.map((s) => <li key={s.source}>{s.source}</li>)}</ul>
                </details>
              ) : (
                <p className="mt-2 text-xs italic text-amber-700">General AI response — not found in the current knowledge base.</p>
              ))}
            </div>
          </div>
        ))}
        {loading && <div className="w-fit rounded-2xl bg-green-50 px-4 py-2.5 text-sm text-gray-500">Thinking…</div>}
        <div ref={end} />
      </div>

      <div className="flex gap-2 border-t border-green-100 p-4">
        <textarea
          rows={1} value={text} onChange={(e) => setText(e.target.value)} placeholder="Ask a question…"
          onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); send(); } }}
          className="flex-1 resize-none rounded-xl border border-green-200 px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-green-400"
        />
        <button onClick={() => send()} disabled={loading || !text.trim()} className="rounded-xl bg-green-600 px-5 text-sm font-medium text-white hover:bg-green-700 disabled:opacity-50">Send</button>
      </div>
    </div>
  );
}
