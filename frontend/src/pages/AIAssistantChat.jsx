import { useState } from "react";
import api from "../api/axios.js";

export default function AIAssistantChat() {
  const [messages, setMessages] = useState([
    {
      role: "assistant",
      text: "Ask me to compare two routes and I'll explain the carbon difference using the real computed numbers — not a guess.",
    },
  ]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSend(e) {
    e.preventDefault();
    if (!input.trim()) return;

    const userMsg = { role: "user", text: input };
    setMessages((m) => [...m, userMsg]);
    setInput("");
    setLoading(true);

    try {
      const { data } = await api.post("/ai-suggestion", {
        question: userMsg.text,
      });
      setMessages((m) => [
        ...m,
        { role: "assistant", text: data.answer },
      ]);
    } catch (err) {
      setMessages((m) => [
        ...m,
        {
          role: "assistant",
          text:
            err.response?.data?.message ||
            "Couldn't reach the backend — is it running on port 5000?",
        },
      ]);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex flex-col h-[calc(100vh-4rem)] max-w-2xl">
      <h1 className="text-2xl font-semibold mb-1">AI assistant</h1>
      <p className="text-slate-soft text-sm mb-6">
        Grounded in computed route data — every answer traces back to a number.
      </p>

      <div className="flex-1 overflow-y-auto flex flex-col gap-3 mb-4 pr-1">
        {messages.map((m, i) => (
          <div
            key={i}
            className={`max-w-[80%] px-4 py-3 rounded-sm text-sm ${
              m.role === "user"
                ? "self-end bg-forest text-paper"
                : "self-start bg-white border border-moss-light text-ink"
            }`}
          >
            {m.text}
          </div>
        ))}
        {loading && (
          <div className="self-start text-sm text-slate-soft px-4">
            Thinking…
          </div>
        )}
      </div>

      <form onSubmit={handleSend} className="flex gap-2">
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="e.g. Why is Route B greener despite being longer?"
          className="flex-1 border border-moss-light rounded-sm px-3 py-2 focus:outline-none focus:ring-1 focus:ring-forest"
        />
        <button
          type="submit"
          disabled={loading}
          className="px-4 py-2 rounded-sm bg-forest text-paper hover:bg-forest-light transition-colors disabled:opacity-60"
        >
          Send
        </button>
      </form>
    </div>
  );
}
