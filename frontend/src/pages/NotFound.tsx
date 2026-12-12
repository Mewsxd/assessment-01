
import { Link } from "react-router-dom";

export default function NotFound() {
  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center text-center">
      <h1 className="text-6xl font-bold text-slate-200">404</h1>
      <h2 className="mt-4 text-xl font-bold text-slate-900">Page not found</h2>
      <Link to="/" className="mt-5 rounded-lg bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white">
        Return to workspace
      </Link>
    </div>
  );
}
