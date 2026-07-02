import { useState } from "react";
import { useUser } from "@clerk/nextjs";

export default function ChatConsole() {
  const { user } = useUser();
  const [messages, setMessages] = useState<{role: string, content: string}[]>([]);
  const [input, setInput] = useState("");

  const sendMessage = async () => {
    if (!input.trim()) return;
    const res = await fetch(`${process.env.NEXT_PUBLIC_API_BASE}/agents/medication-adherence/chat`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: input, userId: user?.id })
    });
    const data = await res.json();
    setMessages([...messages, {role: "user", content: input}, {role: "assistant", content: data.response}]);
    setInput("");
  };

  return (
    <div className="bg-white p-4 rounded-xl shadow-sm border col-span-2">
      <h2 className="font-semibold mb-2">Chat Console</h2>
      <div className="h-64 overflow-auto bg-gray-50 p-2 mb-2 border rounded">
        {messages.map((m, i) => <p key={i} className={m.role === "user" ? "text-right text-blue-600" : "text-left text-gray-800"}>{m.content}</p>)}
      </div>
      <input className="border p-2 w-full mb-2" value={input} onChange={(e) => setInput(e.target.value)} />
      <button onClick={sendMessage} className="bg-emerald-600 text-white px-4 py-2 rounded">Send</button>
    </div>
  );
}
