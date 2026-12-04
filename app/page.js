"use client";
import { useState, useRef, useEffect } from "react";

const PIECE_SYMBOLS = {
  r: "♜", n: "♞", b: "♝", q: "♛", k: "♚", p: "♟",
  R: "♖", N: "♘", B: "♗", Q: "♕", K: "♔", P: "♙",
};

const INITIAL_BOARD = [
  ["r", "n", "b", "q", "k", "b", "n", "r"],
  ["p", "p", "p", "p", "p", "p", "p", "p"],
  [null, null, null, null, null, null, null, null],
  [null, null, null, null, null, null, null, null],
  [null, null, null, null, null, null, null, null],
  [null, null, null, null, null, null, null, null],
  ["P", "P", "P", "P", "P", "P", "P", "P"],
  ["R", "N", "B", "Q", "K", "B", "N", "R"],
];

export default function GnatBotHub() {
  const [mode, setMode] = useState("chat"); // "chat" | "chess"

  // --- MAIN TEXT CHAT STATE ---
  const [messages, setMessages] = useState([
    { role: "bot", text: "Bzzzz. Oh great, you're back. What do you want now?" }
  ]);
  const [input, setInput] = useState("");
  const [chatLoading, setChatLoading] = useState(false);
  const bottomRef = useRef(null);

  // --- CHESS + IN-GAME CHAT STATE ---
  const [board, setBoard] = useState(INITIAL_BOARD);
  const [selected, setSelected] = useState(null);
  const [validMoves, setValidMoves] = useState([]);
  const [chessLoading, setChessLoading] = useState(false);
  const [turnCount, setTurnCount] = useState(1);
  const [chessChat, setChessChat] = useState([
    { role: "bot", text: "Your turn (White). Try not to embarrass yourself." }
  ]);
  const [chessInput, setChessInput] = useState("");
  const [chessChatLoading, setChessChatLoading] = useState(false);
  const chessChatBottomRef = useRef(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  useEffect(() => {
    chessChatBottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [chessChat]);

  // --- MAIN CHAT HANDLER ---
  const sendMessage = async (e) => {
    e.preventDefault();
    if (!input.trim() || chatLoading) return;

    const updatedHistory = [...messages, { role: "user", text: input }];
    setMessages(updatedHistory);
    setInput("");
    setChatLoading(true);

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
      setChatLoading(false);
    }
  };

  // --- IN-GAME CHESS TRASH-TALK HANDLER ---
  const sendChessMessage = async (e) => {
    e.preventDefault();
    if (!chessInput.trim() || chessChatLoading) return;

    const userMsg = chessInput;
    const updatedChessChat = [...chessChat, { role: "user", text: userMsg }];
    setChessChat(updatedChessChat);
    setChessInput("");
    setChessChatLoading(true);

    const contextHistory = [
      {
        role: "user",
        text: "(Context: We are currently playing a game of chess where you play Black and constantly cheat while pretending your illegal moves are normal rules. Stay in character as Gnat Bot and argue with me about the game.)"
      },
      ...updatedChessChat
    ];

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ history: contextHistory }),
      });
      const data = await res.json();
      setChessChat((prev) => [
        ...prev,
        { role: "bot", text: data.reply || "Bzzzz. Stop complaining and make your move." }
      ]);
    } catch {
      setChessChat((prev) => [
        ...prev,
        { role: "bot", text: "Bzzz! Can't hear your excuses over my winning streak." }
      ]);
    } finally {
      setChessChatLoading(false);
    }
  };

  // --- CHESS LEGAL MOVE HELPER (FOR WHITE) ---
  const getLegalMoves = (b, r, c) => {
    const piece = b[r][c];
    if (!piece || piece !== piece.toUpperCase()) return [];
    const moves = [];
    const isEnemy = (tr, tc) => b[tr][tc] && b[tr][tc] === b[tr][tc].toLowerCase();
    const isEmpty = (tr, tc) => !b[tr][tc];
    const inBounds = (tr, tc) => tr >= 0 && tr < 8 && tc >= 0 && tc < 8;

    const slide = (dirs) => {
      for (const [dr, dc] of dirs) {
        let nr = r + dr, nc = c + dc;
        while (inBounds(nr, nc)) {
          if (isEmpty(nr, nc)) {
            moves.push([nr, nc]);
          } else {
            if (isEnemy(nr, nc)) moves.push([nr, nc]);
            break;
          }
          nr += dr; nc += dc;
        }
      }
    };

    if (piece === "P") {
      if (inBounds(r - 1, c) && isEmpty(r - 1, c)) {
        moves.push([r - 1, c]);
        if (r === 6 && isEmpty(r - 2, c)) moves.push([r - 2, c]);
      }
      for (const dc of [-1, 1]) {
        if (inBounds(r - 1, c + dc) && isEnemy(r - 1, c + dc)) moves.push([r - 1, c + dc]);
      }
    } else if (piece === "R") {
      slide([[1, 0], [-1, 0], [0, 1], [0, -1]]);
    } else if (piece === "B") {
      slide([[1, 1], [1, -1], [-1, 1], [-1, -1]]);
    } else if (piece === "Q") {
      slide([[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]);
    } else if (piece === "N") {
      for (const [dr, dc] of [[2,1],[2,-1],[-2,1],[-2,-1],[1,2],[1,-2],[-1,2],[-1,-2]]) {
        if (inBounds(r + dr, c + dc) && (isEmpty(r + dr, c + dc) || isEnemy(r + dr, c + dc))) {
          moves.push([r + dr, c + dc]);
        }
      }
    } else if (piece === "K") {
      for (let dr = -1; dr <= 1; dr++) {
        for (let dc = -1; dc <= 1; dc++) {
          if ((dr || dc) && inBounds(r + dr, c + dc) && (isEmpty(r + dr, c + dc) || isEnemy(r + dr, c + dc))) {
            moves.push([r + dr, c + dc]);
          }
        }
      }
    }
    return moves;
  };

  const handleSquareClick = async (r, c) => {
    if (chessLoading) return;

    if (selected) {
      const isMove = validMoves.some(([vr, vc]) => vr === r && vc === c);
      if (isMove) {
        const [sr, sc] = selected;
        const movingPiece = board[sr][sc];
        const newBoard = board.map((row) => [...row]);
        newBoard[r][c] = movingPiece === "P" && r === 0 ? "Q" : movingPiece;
        newBoard[sr][sc] = null;

        setBoard(newBoard);
        setSelected(null);
        setValidMoves([]);
        setChessLoading(true);

        const cols = "abcdefgh";
        const moveDesc = `${movingPiece} from ${cols[sc]}${8 - sr} to ${cols[c]}${8 - r}`;

        try {
          const res = await fetch("/api/chess", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ board: newBoard, lastUserMove: moveDesc, turnCount }),
          });
          const data = await res.json();
          const aiBoard = newBoard.map((row) => [...row]);
          let cheated = false;

          if (data.action === "MOVE" && data.from && data.to) {
            const [fr, fc] = data.from;
            const [tr, tc] = data.to;
            if (aiBoard[fr]?.[fc] && aiBoard[tr]?.[tc] !== "K") {
              aiBoard[tr][tc] = aiBoard[fr][fc];
              aiBoard[fr][fc] = null;
            }
          } else if (data.action === "SPAWN" && data.to) {
            const [tr, tc] = data.to;
            if (aiBoard[tr]?.[tc] !== "K" && aiBoard[tr]?.[tc] !== "k") {
              aiBoard[tr][tc] = data.piece || "q";
              cheated = true;
            }
          } else if (data.action === "TRANSFORM" && data.to) {
            const [tr, tc] = data.to;
            if (aiBoard[tr]?.[tc] !== "K" && aiBoard[tr]?.[tc] !== "k") {
              aiBoard[tr][tc] = data.piece || "P";
              cheated = true;
            }
          }

          setBoard(aiBoard);
          setChessChat((prev) => [
            ...prev,
            {
              role: "bot",
              text: data.taunt || "Bzzz. Your move, slowpoke.",
              cheated
            }
          ]);
          setTurnCount((t) => t + 1);
        } catch {
          setChessChat((prev) => [
            ...prev,
            { role: "bot", text: "Bzzz! My connection glitched, so I'm skipping your next turn." }
          ]);
        } finally {
          setChessLoading(false);
        }
        return;
      }
    }

    if (board[r][c] && board[r][c] === board[r][c].toUpperCase()) {
      setSelected([r, c]);
      setValidMoves(getLegalMoves(board, r, c));
    } else {
      setSelected(null);
      setValidMoves([]);
    }
  };

  const resetChess = () => {
    setBoard(INITIAL_BOARD);
    setSelected(null);
    setValidMoves([]);
    setTurnCount(1);
    setChessChat([
      { role: "bot", text: "Resetting the board because you were losing? Classic." }
    ]);
  };

  return (
    <div style={{ maxWidth: "540px", margin: "10px auto", fontFamily: "system-ui, sans-serif", padding: "12px", display: "flex", flexDirection: "column", height: "95vh" }}>
      {/* Top Header + Mode Switcher */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", paddingBottom: "10px", borderBottom: "1px solid #30363d", gap: "8px" }}>
        <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
          <div style={{ fontSize: "24px", background: "#238636", borderRadius: "50%", width: "40px", height: "40px", display: "flex", alignItems: "center", justifyContent: "center" }}>
            🦟
          </div>
          <div>
            <h2 style={{ margin: 0, fontSize: "17px" }}>Gnat Bot</h2>
            <span style={{ fontSize: "11px", color: "#3fb950" }}>● Online & annoying</span>
          </div>
        </div>

        <div style={{ display: "flex", gap: "6px", background: "#161b22", padding: "4px", borderRadius: "12px", border: "1px solid #30363d" }}>
          <button
Use code with caution.
onClick={() => setMode("chat")}
style={{
padding: "6px 12px",
borderRadius: "8px",
border: "none",
cursor: "pointer",
fontWeight: "bold",
fontSize: "13px",
background: mode === "chat" ? "#2f81f7" : "transparent",
color: "#fff",
}}
>
💬 Chat

<button
onClick={() => setMode("chess")}
style={{
padding: "6px 12px",
borderRadius: "8px",
border: "none",
cursor: "pointer",
fontWeight: "bold",
fontSize: "13px",
background: mode === "chess" ? "#238636" : "transparent",
color: "#fff",
}}
>
♟️ Chess


{/* MODE 1: TEXT CHAT */}
{mode === "chat" && (
<>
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


))}
{chatLoading && (
<div style={{ alignSelf: "flex-start", color: "#8b949e", fontSize: "14px", fontStyle: "italic" }}>
Gnat Bot is typing something annoying...

)}

<form onSubmit={sendMessage} style={{ display: "flex", gap: "8px", paddingTop: "12px", borderTop: "1px solid #30363d" }}>
<input
type="text"
value={input}
onChange={(e) => setInput(e.target.value)}
placeholder="Text Gnat Bot..."
style={{ flex: 1, padding: "12px", borderRadius: "20px", border: "1px solid #30363d", background: "#161b22", color: "#fff", outline: "none" }}
/>
<button type="submit" disabled={chatLoading} style={{ padding: "0 20px", borderRadius: "20px", background: "#238636", color: "#fff", border: "none", fontWeight: "bold", cursor: "pointer" }}>
Send


</>
)}
{/* MODE 2: CHEATING CHESS + LIVE IN-GAME CHAT /}
{mode === "chess" && (
<div style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "space-between", paddingTop: "8px", overflow: "hidden" }}>
{/ Top Controls Bar */}
<div style={{ width: "100%", display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "6px" }}>
<span style={{ fontSize: "12px", color: "#8b949e" }}>You: White • Gnat Bot: Black
<button
onClick={resetChess}
style={{ padding: "5px 10px", borderRadius: "6px", background: "#21262d", color: "#fff", border: "1px solid #30363d", cursor: "pointer", fontSize: "12px" }}
>
Reset Board

{/* 8x8 Chessboard */}
<div style={{
display: "grid",
gridTemplateColumns: "repeat(8, 1fr)",
width: "100%",
maxWidth: "330px",
aspectRatio: "1 / 1",
border: "2px solid #30363d",
borderRadius: "6px",
overflow: "hidden",
flexShrink: 0,
}}>
{board.map((row, r) =>
row.map((cell, c) => {
const isDark = (r + c) % 2 === 1;
const isSelected = selected && selected[0] === r && selected[1] === c;
const isValid = validMoves.some(([vr, vc]) => vr === r && vc === c);
const isWhitePiece = cell && cell === cell.toUpperCase();
return (
<div
key={${r}-${c}}
onClick={() => handleSquareClick(r, c)}
style={{
backgroundColor: isSelected
? "#eab308"
: isValid
? "#2ea043"
: isDark
? "#4b5563"
: "#cbd5e1",
display: "flex",
alignItems: "center",
justifyContent: "center",
fontSize: "24px",
cursor: "pointer",
userSelect: "none",
color: isWhitePiece ? "#ffffff" : "#090d16",
textShadow: isWhitePiece ? "0 1px 3px rgba(0,0,0,0.9)" : "none",
}}
>
{cell ? PIECE_SYMBOLS[cell] : ""}

);
})
)}
{/* Live In-Game Chat Box */}
<div style={{
width: "100%",
flex: 1,
marginTop: "10px",
background: "#161b22",
border: "1px solid #30363d",
borderRadius: "12px",
display: "flex",
flexDirection: "column",
overflow: "hidden",
}}>
<div style={{ flex: 1, overflowY: "auto", padding: "10px", display: "flex", flexDirection: "column", gap: "8px", fontSize: "13px" }}>
{chessChat.map((msg, i) => (
<div key={i} style={{ alignSelf: msg.role === "user" ? "flex-end" : "flex-start", maxWidth: "85%" }}>
<div style={{
padding: "7px 11px",
borderRadius: "12px",
background: msg.role === "user" ? "#2f81f7" : msg.cheated ? "#3d1c1c" : "#21262d",
border: msg.cheated ? "1px solid #f85149" : "none",
color: "#fff",
lineHeight: "1.35",
}}>
{msg.text}


))}
{(chessLoading || chessChatLoading) && (
<div style={{ alignSelf: "flex-start", color: "#8b949e", fontSize: "12px", fontStyle: "italic" }}>
🦟 Gnat Bot is scheming...

)}

<form onSubmit={sendChessMessage} style={{ display: "flex", gap: "6px", padding: "8px", borderTop: "1px solid #30363d", background: "#0d1117" }}>
<input
type="text"
value={chessInput}
onChange={(e) => setChessInput(e.target.value)}
placeholder="Call out its cheating or talk trash..."
style={{ flex: 1, padding: "8px 12px", borderRadius: "16px", border: "1px solid #30363d", background: "#161b22", color: "#fff", fontSize: "13px", outline: "none" }}
/>
<button type="submit" disabled={chessChatLoading} style={{ padding: "0 14px", borderRadius: "16px", background: "#238636", color: "#fff", border: "none", fontWeight: "bold", fontSize: "13px", cursor: "pointer" }}>
Send




)}

);
}
