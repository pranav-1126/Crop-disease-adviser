import { useRef, useState } from "react";
import { Link } from "react-router-dom";
import { predictDisease } from "../services/api.js";

const CROPS = [["tomato", "🍅 Tomato"], ["potato", "🥔 Potato"], ["corn", "🌽 Corn"]];
const pretty = (c) => c.replaceAll("___", " — ").replaceAll("_", " ");

export default function Detect() {
  const [crop, setCrop] = useState("tomato");
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState(null);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");
  const [drag, setDrag] = useState(false);
  const input = useRef(null);

  const pick = (f) => {
    if (!f || !f.type.startsWith("image/")) return setError("Please choose an image file.");
    setFile(f); setPreview(URL.createObjectURL(f)); setResult(null); setError("");
  };
  const remove = () => { setFile(null); setPreview(null); setResult(null); setError(""); input.current.value = ""; };
  const analyze = async () => {
    setLoading(true); setError(""); setResult(null);
    try { setResult(await predictDisease(file, crop)); }
    catch (e) { setError(e.message); }
    finally { setLoading(false); }
  };
  const healthy = result?.predicted_class.endsWith("healthy");

  return (
    <div className="mx-auto max-w-2xl space-y-5">
      <h1 className="text-2xl font-bold text-green-800">Disease Detection</h1>
      <div>
        <p className="mb-2 text-sm text-gray-600">Select the crop (each crop has its own model)</p>
        <div className="flex gap-2">
          {CROPS.map(([id, label]) => (
            <button key={id} onClick={() => { setCrop(id); setResult(null); }}
              className={`rounded-full px-4 py-1.5 text-sm font-medium ${crop === id ? "bg-green-600 text-white" : "border border-green-200 bg-white text-green-800 hover:bg-green-50"}`}>{label}</button>
          ))}
        </div>
      </div>
      <div
        onClick={() => !preview && input.current.click()}
        onDragOver={(e) => { e.preventDefault(); setDrag(true); }}
        onDragLeave={() => setDrag(false)}
        onDrop={(e) => { e.preventDefault(); setDrag(false); pick(e.dataTransfer.files[0]); }}
        className={`grid min-h-[260px] place-items-center rounded-2xl border-2 border-dashed bg-white p-4 text-center ${drag ? "border-green-500 bg-green-50" : "border-green-200"} ${preview ? "" : "cursor-pointer"}`}
      >
        {preview ? <img src={preview} alt="Crop leaf" className="max-h-72 rounded-xl object-contain" /> : (
          <div className="text-gray-500">
            <p>Drag and drop a {crop} leaf image here</p>
            <button type="button" className="mt-3 rounded-full bg-green-100 px-4 py-1.5 text-sm font-medium text-green-800">Browse</button>
          </div>
        )}
        <input ref={input} type="file" accept="image/*" hidden onChange={(e) => pick(e.target.files[0])} />
      </div>
      <div className="flex gap-3">
        <button onClick={analyze} disabled={!file || loading} className="rounded-full bg-green-600 px-6 py-2 font-medium text-white hover:bg-green-700 disabled:opacity-50">
          {loading ? "Analyzing…" : "Analyze Image"}
        </button>
        {preview && <button onClick={remove} className="rounded-full border border-gray-300 bg-white px-5 py-2 text-sm">Remove</button>}
      </div>
      {error && <div className="rounded-xl bg-amber-50 p-3 text-sm text-amber-800">{error}</div>}
      {result && (
        <div className="space-y-4 rounded-2xl bg-white p-5 shadow-sm">
          <div>
            <h2 className="text-xl font-semibold">{pretty(result.predicted_class)}</h2>
            {healthy && <span className="text-sm text-green-700">The leaf looks healthy.</span>}
          </div>
          <div>
            <div className="mb-1 text-sm text-gray-600">Confidence: {result.confidence}%</div>
            <div className="h-2 rounded-full bg-green-100"><div className="h-2 rounded-full bg-green-600" style={{ width: `${result.confidence}%` }} /></div>
          </div>
          <ul className="space-y-1 text-sm text-gray-600">
            {result.top_3.map((t) => <li key={t.class} className="flex justify-between"><span>{pretty(t.class)}</span><span>{t.confidence}%</span></li>)}
          </ul>
          {!healthy && (
            <div className="rounded-xl bg-green-50 p-3 text-sm">
              <b>Treatment and prevention:</b> ask the <Link className="text-green-700 underline" to="/chat">AI Chatbot</Link> about symptoms, treatment and prevention.
            </div>
          )}
        </div>
      )}
    </div>
  );
}
