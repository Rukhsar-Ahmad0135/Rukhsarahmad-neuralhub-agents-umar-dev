import { useState } from "react";

export default function EducationTester({ onCall }: { onCall: (tool: string, params: any) => void }) {
  const [medName, setMedName] = useState("");
  return (
    <div className="bg-white p-4 rounded-xl shadow-sm border">
      <h2 className="font-semibold mb-2">Medication Education</h2>
      <input className="border p-2 w-full mb-2" placeholder="Medication Name" value={medName} onChange={(e) => setMedName(e.target.value)} />
      <button onClick={() => onCall("explain_medication", { medication_name: medName })} className="bg-emerald-600 text-white px-4 py-2 rounded">Explain</button>
    </div>
  );
}
