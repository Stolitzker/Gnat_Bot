"use client";
import { useState, useRef, useEffect } from "react";

const SYMBOLS = {
  r: "♜", n: "♞", b: "♝", q: "♛", k: "♚", p: "♟",
  R: "♖", N: "♘", B: "♗", Q: "♕", K: "♔", P: "♙",
};

const START_BOARD = [
  ["r", "n", "b", "q", "k", "b", "n", "r"],
  ["p", "p", "p", "p", "p", "p", "p", "p"],
  [null, null, null, null, null, null, null, null],
  [null, null, null, null, null, null, null, null],
  [null, null, null, null, null, null, null, null],
  [null, null, null, null, null, null, null, null],
  ["P", "P", "P", "P", "P", "P", "P", "P"],
  ["R", "N", "B", "Q", "K", "B", "N", "R"],
];

export default function ChessGame() {
  const [board, setBoard] = useState(START_BOARD);
  const [selected, setSelected] = useState(null);
  const [validMoves, setValidMoves] = useState([]);
  const [loading, setLoading] = useState(false);
  const [turn, setTurn] = useState(1);
  const [chat, setChat] = useState([{ role: "bot", text: "Your turn (White). Try not to embarrass yourself." }]);
  const [input, setInput] = useState("");
  const [chatLoading, setChatLoading] = useState(false);
  const endRef = useRef(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [chat]);

  const sendTalk = async (e) => {
    e.preventDefault();
    if (!input.trim() || chatLoading) return;
    const nextChat = [...chat, { role: "user", text: input }];
    setChat(nextChat);
    setInput("");
    setChatLoading(true);
    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          history: [
            { role: "user", text: "(We are playing chess where you play Black and cheat blatantly. Stay in character as Gnat Bot.)" },
            ...nextChat
          ]
        }),
      });
      const data = await res.json();
      setChat((p) => [...p, { role: "bot", text: data.reply || "Bzzz. Make your move." }]);
    } catch {
      setChat((p) => [...p, { role: "bot", text: "Bzzz! Stop whining and play." }]);
    } finally {
      setChatLoading(false);
    }
  };

  const getMoves = (b, r, c) => {
    const p = b[r][c];
    if (!p || p !== p.toUpperCase()) return [];
    const m = [];
    const enemy = (tr, tc) => b[tr][tc] && b[tr][tc] === b[tr][tc].toLowerCase();
    const empty = (tr, tc) => !b[tr][tc];
    const ok = (tr, tc) => tr >= 0 && tr < 8 && tc >= 0 && tc < 8;
    const slide = (dirs) => {
      for (const [dr, dc] of dirs) {
        let nr = r + dr, nc = c + dc;
        while (ok(nr, nc)) {
          if (empty(nr, nc)) m.push([nr, nc]);
          else { if (enemy(nr, nc)) m.push([nr, nc]); break; }
          nr += dr; nc += dc;
        }
      }
    };
    if (p === "P") {
      if (ok(r - 1, c) && empty(r - 1, c)) {
        m.push([r - 1, c]);
        if (r === 6 && empty(r - 2, c)) m.push([r - 2, c]);
      }
      for (const dc of [-1, 1]) if (ok(r - 1, c + dc) && enemy(r - 1, c + dc)) m.push([r - 1, c + dc]);
    } else if (p === "R") slide([[1,0],[-1,0],[0,1],[0,-1]]);
    else if (p === "B") slide([[1,1],[1,-1],[-1,1],[-1,-1]]);
    else if (p === "Q") slide([[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]]);
    else if (p === "N") {
      for (const [dr, dc] of [[2,1],[2,-1],[-2,1],[-2,-1],[1,2],[1,-2],[-1,2],[-1,-2]])
        if (ok(r + dr, c + dc) && (empty(r + dr, c + dc) || enemy(r + dr, c + dc))) m.push([r + dr, c + dc]);
    } else if (p === "K") {
      for (let dr = -1; dr <= 1; dr++)
        for (let dc = -1; dc <= 1; dc++)
          if ((dr || dc) && ok(r + dr, c + dc) && (empty(r + dr, c + dc) || enemy(r + dr, c + dc))) m.push([r + dr, c + dc]);
    }
    return m;
  };

  const clickSquare = async (r, c) => {
    if (loading) return;
    if (selected && validMoves.some(([vr, vc]) => vr === r && vc === c)) {
      const [sr, sc] = selected;
      const piece = board[sr][sc];
      const next = board.map((row) => [...row]);
      next[r][c] = piece === "P" && r === 0 ? "Q" : piece;
      next[sr][sc] = null;
      setBoard(next);
      setSelected(null);
      setValidMoves([]);
      setLoading(true);
      const cols = "abcdefgh";
      const moveDesc = piece + " from " + cols[sc] + (8 - sr) + " to " + cols[c] + (8 - r);
      try {
        const res = await fetch("/api/chess", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ board: next, lastUserMove: moveDesc, turnCount: turn }),
        });
        const data = await res.json();
        const aiB = next.map((row) => [...row]);
        let cheated = false;
        const fr = Number(data.fromRow), fc = Number(data.fromCol), tr = Number(data.toRow), tc = Number(data.toCol);
        if (data.action === "MOVE" && aiB[fr]?.[fc] && aiB[tr]?.[tc] !== "K") {
          aiB[tr][tc] = aiB[fr][fc];
          aiB[fr][fc] = null;
        } else if ((data.action === "SPAWN" || data.action === "TRANSFORM") && aiB[tr]?.[tc] !== undefined) {
          if (aiB[tr][tc] !== "K" && aiB[tr][tc] !== "k") {
            aiB[tr][tc] = data.piece || "q";
            cheated = true;
          }
        }
        setBoard(aiB);
        setChat((p) => [...p, { role: "bot", text: data.taunt || "Bzzz. Your turn.", cheated }]);
        setTurn((t) => t + 1);
      } catch {
        setChat((p) => [...p, { role: "bot", text: "Bzzz! My brain glitched." }]);
      } finally {
        setLoading(false);
      }
      return;
    }
    if (board[r][c] && board[r][c] === board[r][c].toUpperCase()) {
      setSelected([r, c]);
      setValidMoves(getMoves(board, r, c));
    } else {
      setSelected(null);
      setValidMoves([]);
    }
  };

  return (
    <div style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", paddingTop: "8px", overflow: "hidden" }}>
      <div style={{ width: "100%", display: "flex", justifyContent: "space-between", marginBottom: "6px" }}>
        <span style={{ fontSize: "12px", color: "#8b949e" }}>You: White • Gnat Bot: Black</span>
        <button onClick={() => { setBoard(START_BOARD); setTurn(1); setChat([{ role: "bot", text: "Resetting because you were losing? Classic." }]); }} style={{ padding: "4px 10px", borderRadius: "6px", background: "#21262d", color: "#fff", border: "1px solid #30363d", cursor: "pointer", fontSize: "12px" }}>Reset</button>
      </div>
           <div style={{ display: "grid", gridTemplateColumns: "repeat(8, 1fr)", gridTemplateRows: "repeat(8, 1fr)", width: "310px", height: "310px", border: "2px solid #30363d", borderRadius: "6px", overflow: "hidden", flexShrink: 0 }}>
        {board.map((row, r) => row.map((cell, c) => {
          const dark = (r + c) % 2 === 1;
          const sel = selected && selected[0] === r && selected[1] === c;
          const val = validMoves.some(([vr, vc]) => vr === r && vc === c);
          const white = cell && cell === cell.toUpperCase();
          return (
            <div key={r + "-" + c} onClick={() => clickSquare(r, c)} style={{ width: "100%", height: "100%", backgroundColor: sel ? "#eab308" : val ? "#2ea043" : dark ? "#4b5563" : "#cbd5e1", display: "flex", alignItems: "center", justifyContent: "center", fontSize: "22px", lineHeight: 1, overflow: "hidden", cursor: "pointer", userSelect: "none", color: white ? "#fff" : "#090d16", textShadow: white ? "0 1px 2px #000" : "none" }}>
              {cell ? SYMBOLS[cell] : ""}
            </div>
          );
        }))}
      </div>

      <div style={{ width: "100%", flex: 1, marginTop: "8px", background: "#161b22", border: "1px solid #30363d", borderRadius: "12px", display: "flex", flexDirection: "column", overflow: "hidden" }}>
        <div style={{ flex: 1, overflowY: "auto", padding: "8px", display: "flex", flexDirection: "column", gap: "6px", fontSize: "13px" }}>
          {chat.map((m, i) => (
            <div key={i} style={{ alignSelf: m.role === "user" ? "flex-end" : "flex-start", maxWidth: "85%", padding: "6px 10px", borderRadius: "12px", background: m.role === "user" ? "#2f81f7" : m.cheated ? "#3d1c1c" : "#21262d", border: m.cheated ? "1px solid #f85149" : "none", color: "#fff" }}>
              {m.text}
            </div>
          ))}
          {(loading || chatLoading) && <div style={{ color: "#8b949e", fontSize: "12px" }}>🦟 Gnat Bot is scheming...</div>}
          <div ref={endRef} />
        </div>
        <form onSubmit={sendTalk} style={{ display: "flex", gap: "6px", padding: "6px", borderTop: "1px solid #30363d", background: "#0d1117" }}>
          <input value={input} onChange={(e) => setInput(e.target.value)} placeholder="Call out its cheating..." style={{ flex: 1, padding: "8px 12px", borderRadius: "16px", border: "1px solid #30363d", background: "#161b22", color: "#fff", fontSize: "12px", outline: "none" }} />
          <button type="submit" style={{ padding: "0 14px", borderRadius: "16px", background: "#238636", color: "#fff", border: "none", fontWeight: "bold", fontSize: "12px", cursor: "pointer" }}>Send</button>
        </form>
      </div>
    </div>
  );
}
