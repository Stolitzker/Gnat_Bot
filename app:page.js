"use client";
import { useState, useRef, useEffect } from "react";

export default function GnatBot() {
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

    const updatedHistory = [...messages, { role: "user", text: input }];
    setMessages(updatedHistory);
    setInput("");
    setLoading(true);

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ history: updatedHistory }),
      });
      const data = await res.json();
      setMessages((prev) => [
        ...prev,
        { role: "bot", text: data.reply || data.error || "Bzzz... error." }
      ]);
    } catch {
      setMessages((prev) => [
        ...prev,
        { role: "bot", text: "Your Wi-Fi is trash. Fix it and text me again." }
      ]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ maxWidth: "500px", margin: "20px auto", fontFamily: "system-ui, sans-serif", padding: "16px", display: "flex", flexDirection: "column", height: "90vh" }}>
      <div style={{ display: "flex", alignItems: "center", gap: "12px", paddingBottom: "12px", borderBottom: "1px solid #30363d" }}>
        <div style={{ fontSize: "28px", background: "#238636", borderRadius: "50%", width: "45px", height: "45px", display: "flex", alignItems: "center", justifyContent: "center" }}>
          🦟
        </div>
        <div>
          <h2 style={{ margin: 0, fontSize: "18px" }}>Gnat Bot</h2>
          <span style={{ fontSize: "12px", color: "#3fb950" }}>● Online & ready to bother you</span>
        </div>
      </div>

      <div style={{ flex: 1, overflowY: "auto", padding: "16px 0", display: "flex", flexDirection: "column", gap: "12px" }}>
        {messages.map((msg, i) => (
          <div key={i} style={{ alignSelf: msg.role === "user" ? "flex-end" : "flex-start", maxWidth: "80%" }}>
            <div style={{
              padding: "10px 14px",
              borderRadius: "16px",
              background: msg.role === "user" ? "#2f81f7" : "#21262d",
              color: "#fff",
              lineHeight: "1.4",
              borderBottomRightRadius: msg.role === "user" ? "4px" : "16px",
              borderBottomLeftRadius: msg.role === "bot" ? "4px" : "16px",
            }}>
              {msg.text}
            </div>
          </div>
        ))}
        {loading && (
          <div style={{ alignSelf: "flex-start", color: "#8b949e", fontSize: "14px", fontStyle: "italic" }}>
            Gnat Bot is typing something annoying...
          </div>
        )}
        <div ref={bottomRef} />
      </div>

      <form onSubmit={sendMessage} style={{ display: "flex", gap: "8px", paddingTop: "12px", borderTop: "1px solid #30363d" }}>
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Text Gnat Bot..."
          style={{ flex: 1, padding: "12px", borderRadius: "20px", border: "1px solid #30363d", background: "#161b22", color: "#fff", outline: "none" }}
        />
        <button type="submit" disabled={loading} style={{ padding: "0 20px", borderRadius: "20px", background: "#238636", color: "#fff", border: "none", fontWeight: "bold", cursor: "pointer" }}>
          Send
        </button>
      </form>
    </div>
  );
}
