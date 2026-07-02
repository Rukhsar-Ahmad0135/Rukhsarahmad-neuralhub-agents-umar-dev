import { ModuleId } from "../../../../../utils/ai-back-office-admin/types";
import { modules } from "../../../../../constants/ai-back-office-admin/modules";

export function Sidebar({ activeModule, setActiveModule }: { activeModule: ModuleId; setActiveModule: (id: ModuleId) => void }) {
  return (
    <aside className="border-r border-slate-300 bg-white lg:sticky lg:top-0 lg:h-screen lg:overflow-y-auto">
      <div className="border-b border-slate-200 px-5 py-4">
        <p className="text-xs font-semibold tracking-wide text-emerald-700">NeuralHub</p>
        <h1 className="mt-1 text-lg font-semibold leading-7">AI Back-Office Admin Assistant</h1>
        <p className="mt-1 text-xs leading-5 text-slate-500">Medical operations workspace.</p>
      </div>
      <nav className="grid gap-1 p-3">
        {modules.map((module) => (
          <button
            key={module.id}
            type="button"
            onClick={() => setActiveModule(module.id)}
            className={`w-full rounded-md px-3 py-3 text-left transition ${
              activeModule === module.id ? "bg-slate-950 text-white" : "text-slate-700 hover:bg-slate-100"
            }`}
          >
            <span className="block text-sm font-semibold">{module.label}</span>
            <span className={`mt-0.5 block text-xs ${activeModule === module.id ? "text-slate-300" : "text-slate-500"}`}>
              {module.description}
            </span>
          </button>
        ))}
      </nav>
    </aside>
  );
}