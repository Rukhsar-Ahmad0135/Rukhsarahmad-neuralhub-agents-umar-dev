import { useState } from "react";

export default function ReportTester({ onCall }: { onCall: (tool: string, params: any) => void }) {
  const [timeframe, setTimeframe] = useState("7d");
  return (
    <div className="bg-white p-4 rounded-xl shadow-sm border">
      <h2 className="font-semibold mb-2">Adherence Report</h2>
      <select className="border p-2 w-full mb-2" value={timeframe} onChange={(e) => setTimeframe(e.target.value)}>
        <option value="1d">1 Day</option>
        <option value="7d">7 Days</option>
        <option value="30d">30 Days</option>
      </select>
      <button onClick={() => onCall("generate_adherence_report", { timeframe })} className="bg-emerald-600 text-white px-4 py-2 rounded">Generate</button>
    </div>
  );
}
