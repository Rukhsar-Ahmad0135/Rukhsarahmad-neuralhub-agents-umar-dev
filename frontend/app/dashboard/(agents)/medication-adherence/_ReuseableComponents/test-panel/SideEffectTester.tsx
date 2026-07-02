import { useState } from "react";

export default function SideEffectTester({ onCall }: { onCall: (tool: string, params: any) => void }) {
  const [symptoms, setSymptoms] = useState("");
  return (
    <div className="bg-white p-4 rounded-xl shadow-sm border">
      <h2 className="font-semibold mb-2">Side Effect Analyzer</h2>
      <input className="border p-2 w-full mb-2" placeholder="Symptoms (comma separated)" value={symptoms} onChange={(e) => setSymptoms(e.target.value)} />
      <button onClick={() => onCall("analyze_side_effect_risk", { symptoms: symptoms.split(",") })} className="bg-emerald-600 text-white px-4 py-2 rounded">Analyze</button>
    </div>
  );
}
