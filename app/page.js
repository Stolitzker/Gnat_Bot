"use client";
import { useState, useRef, useEffect } from "react";
import ChessGame from "./ChessGame";
import BlockWorld from "./BlockWorld";

export default function GnatBotHub() {
  const [mode, setMode] = useState("chat");
  const [messages, setMessages] = useState([
    { role: "bot", text: "Bzzzz. Oh great, you're back. What do you want now?" }
  ]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const bottomRef = useRef(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const sendMessage = async (e) => {
    e.preventDefault();
    if (!input.trim() || loading) return;
    const updated = [...messages, { role: "user", text: input }];
    setMessages(updated);
    setInput("");
    setLoading(true);
    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ history: updated }),
      });
      const data = await res.json();
      setMessages((p) => [...p, { role: "bot", text: data.reply || data.error || "Bzzz... error." }]);
    } catch {
      setMessages((p) => [...p, { role: "bot", text: "Your Wi-Fi is trash. Fix it and text me again." }]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ maxWidth: "560px", margin: "8px auto", fontFamily: "system-ui, sans-serif", padding: "10px", display: "flex", flexDirection: "column", height: "96vh" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", paddingBottom: "10px", borderBottom: "1px solid #30363d", gap: "6px" }}>
        <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
          <div style={{ fontSize: "22px", background: "#238636", borderRadius: "50%", width: "36px", height: "36px", display: "flex", alignItems: "center", justifyContent: "center" }}>
            🦟
          </div>
          <div>
            <h2 style={{ margin: 0, fontSize: "16px" }}>Gnat Bot</h2>
            <span style={{ fontSize: "10px", color: "#3fb950" }}>● Online & annoying</span>
          </div>
        </div>

        <div style={{ display: "flex", gap: "4px", background: "#161b22", padding: "4px", borderRadius: "10px", border: "1px solid #30363d" }}>
          <button onClick={() => setMode("chat")} style={{ padding: "5px 10px", borderRadius: "7px", border: "none", cursor: "pointer", fontWeight: "bold", fontSize: "12px", background: mode === "chat" ? "#2f81f7" : "transparent", color: "#fff" }}>
            💬 Chat
          </button>
          <button onClick={() => setMode("chess")} style={{ padding: "5px 10px", borderRadius: "7px", border: "none", cursor: "pointer", fontWeight: "bold", fontSize: "12px", background: mode === "chess" ? "#238636" : "transparent", color: "#fff" }}>
            ♟️ Chess
          </button>
          <button onClick={() => setMode("world")} style={{ padding: "5px 10px", borderRadius: "7px", border: "none", cursor: "pointer", fontWeight: "bold", fontSize: "12px", background: mode === "world" ? "#9333ea" : "transparent", color: "#fff" }}>
            🧱 3D World
          </button>
        </div>
      </div>

      {mode === "chat" && (
        <div style={{ flex: 1, display: "flex", flexDirection: "column", overflow: "hidden" }}>
          <div style={{ flex: 1, overflowY: "auto", padding: "16px 0", display: "flex", flexDirection: "column", gap: "12px" }}>
            {messages.map((m, i) => (
              <div key={i} style={{ alignSelf: m.role === "user" ? "flex-end" : "flex-start", maxWidth: "80%", padding: "10px 14px", borderRadius: "16px", background: m.role === "user" ? "#2f81f7" : "#21262d", color: "#fff", lineHeight: "1.4" }}>
                {m.text}
              </div>
            ))}
            {loading && <div style={{ color: "#8b949e", fontSize: "13px", fontStyle: "italic" }}>Gnat Bot is typing...</div>}
            <div ref={bottomRef} />
          </div>
          <form onSubmit={sendMessage} style={{ display: "flex", gap: "8px", paddingTop: "10px", borderTop: "1px solid #30363d" }}>
            <input value={input} onChange={(e) => setInput(e.target.value)} placeholder="Text Gnat Bot..." style={{ flex: 1, padding: "12px", borderRadius: "20px", border: "1px solid #30363d", background: "#161b22", color: "#fff", outline: "none" }} />
            <button type="submit" disabled={loading} style={{ padding: "0 20px", borderRadius: "20px", background: "#238636", color: "#fff", border: "none", fontWeight: "bold", cursor: "pointer" }}>Send</button>
          </form>
        </div>
      )}

      {mode === "chess" && <ChessGame />}
      {mode === "world" && <BlockWorld />}
    </div>
  );
}
