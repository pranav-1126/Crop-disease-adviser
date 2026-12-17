import { Link, NavLink } from "react-router-dom";

const item = ({ isActive }) =>
  `rounded-full px-3 py-1.5 text-sm font-medium ${isActive ? "bg-green-600 text-white" : "text-green-800 hover:bg-green-100"}`;

export default function Navbar() {
  return (
    <header className="sticky top-0 z-10 border-b border-green-100 bg-white/90 backdrop-blur">
      <nav className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-2 px-4 py-3">
        <Link to="/" className="text-lg font-bold text-green-700">🌱 Crop Disease Advisor</Link>
        <div className="flex gap-1">
          <NavLink to="/" end className={item}>Home</NavLink>
          <NavLink to="/detect" className={item}>Disease Detection</NavLink>
          <NavLink to="/chat" className={item}>AI Chatbot</NavLink>
        </div>
      </nav>
    </header>
  );
}
