import { useState } from "react";

export default function LogTester({ onCall }: { onCall: (tool: string, params: any) => void }) {
  const [medId, setMedId] = useState("");
  return (
    <div className="bg-white p-4 rounded-xl shadow-sm border">
      <h2 className="font-semibold mb-2">Medication Log</h2>
      <input className="border p-2 w-full mb-2" placeholder="Medication ID" value={medId} onChange={(e) => setMedId(e.target.value)} />
      <div className="flex gap-2">
        <button onClick={() => onCall("log_dose_taken", { medication_id: medId })} className="bg-emerald-600 text-white px-4 py-2 rounded">Log Taken</button>
        <button onClick={() => onCall("log_dose_missed", { medication_id: medId })} className="bg-red-600 text-white px-4 py-2 rounded">Log Missed</button>
      </div>
    </div>
  );
}
