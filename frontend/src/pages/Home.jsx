import { Link } from "react-router-dom";

const Card = ({ icon, title, text, to, cta }) => (
  <div className="rounded-2xl border border-green-100 bg-white p-6 shadow-sm">
    <div className="text-3xl">{icon}</div>
    <h3 className="mt-3 text-lg font-semibold">{title}</h3>
    <p className="mt-1 text-gray-600">{text}</p>
    <Link to={to} className="mt-4 inline-block rounded-full bg-green-600 px-5 py-2 text-sm font-medium text-white hover:bg-green-700">{cta}</Link>
  </div>
);

const Flow = ({ title, steps }) => (
  <div className="rounded-2xl bg-white p-5 shadow-sm">
    <h4 className="mb-3 font-semibold text-green-700">{title}</h4>
    <div className="flex flex-wrap items-center gap-2 text-sm">
      {steps.map((s, i) => (
        <span key={s} className="flex items-center gap-2">
          <span className="rounded-lg bg-green-50 px-3 py-1.5">{s}</span>{i < steps.length - 1 && <span>→</span>}
        </span>
      ))}
    </div>
  </div>
);

export default function Home() {
  return (
    <div className="space-y-10">
      <section className="rounded-3xl bg-gradient-to-br from-green-600 to-green-800 px-6 py-14 text-center text-white">
        <h1 className="text-4xl font-bold">Crop Disease Advisor</h1>
        <p className="mx-auto mt-3 max-w-xl text-green-50">Smart crop disease detection and multilingual agricultural assistance.</p>
      </section>
      <section className="grid gap-5 md:grid-cols-2">
        <Card icon="🍅" title="Crop Disease Detection" text="Upload a crop image and identify a possible disease." to="/detect" cta="Detect Disease" />
        <Card icon="💬" title="AI Agricultural Chatbot" text="Ask questions about symptoms, treatment and prevention in English, Hindi, Hinglish or Marathi." to="/chat" cta="Ask AI" />
      </section>
      <section>
        <h2 className="mb-4 text-xl font-semibold">How It Works</h2>
        <div className="grid gap-4 md:grid-cols-2">
          <Flow title="Disease Detection" steps={["Image", "Disease Prediction Model", "Disease Result"]} />
          <Flow title="AI Chatbot" steps={["Question", "BGE-M3", "ChromaDB", "Gemini", "Answer"]} />
        </div>
      </section>
    </div>
  );
}
