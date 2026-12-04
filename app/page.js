"use client";
import { useState, useRef, useEffect } from "react";
import * as THREE from "three";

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
  const [mode, setMode] = useState("chat");

  // --- MODE 1: MAIN TEXT CHAT STATE ---
  const [messages, setMessages] = useState([
    { role: "bot", text: "Bzzzz. Oh great, you're back. What do you want now?" }
  ]);
  const [input, setInput] = useState("");
  const [chatLoading, setChatLoading] = useState(false);
  const bottomRef = useRef(null);

  // --- MODE 2: CHESS + IN-GAME CHAT STATE ---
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

  // --- MODE 3: 3D BLOCK WORLD STATE ---
  const mountRef = useRef(null);
  const sceneRef = useRef(null);
  const playerMeshRef = useRef(null);
  const gnatMeshRef = useRef(null);
  const blocksMapRef = useRef(new Map());
  const playerPosRef = useRef({ x: 0, z: 3 });
  const gnatTargetRef = useRef({ x: 0, z: -2 });
  const cameraAngleRef = useRef({ yaw: 0, pitch: 0.55, distance: 12 });

  const [selectedColor, setSelectedColor] = useState("#22c55e");
  const [worldChat, setWorldChat] = useState([
    { role: "bot", text: "Bzzzz! Welcome to my 3D world. Drag to spin camera, WASD/Arrows to walk!" }
  ]);
  const [worldInput, setWorldInput] = useState("");
  const [worldAiThinking, setWorldAiThinking] = useState(false);
  const worldChatBottomRef = useRef(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  useEffect(() => {
    chessChatBottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [chessChat]);

  useEffect(() => {
    worldChatBottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [worldChat]);

  // --- CHAT HANDLER ---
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
      setMessages((prev) => [...prev, { role: "bot", text: data.reply || data.error || "Bzzz... error." }]);
    } catch {
      setMessages((prev) => [...prev, { role: "bot", text: "Your Wi-Fi is trash. Fix it and text me again." }]);
    } finally {
      setChatLoading(false);
    }
  };

  // --- CHESS HANDLERS ---
  const sendChessMessage = async (e) => {
    e.preventDefault();
    if (!chessInput.trim() || chessChatLoading) return;
    const userMsg = chessInput;
    const updatedChessChat = [...chessChat, { role: "user", text: userMsg }];
    setChessChat(updatedChessChat);
    setChessInput("");
    setChessChatLoading(true);
    const contextHistory = [
      { role: "user", text: "(Context: We are playing chess where you play Black and constantly cheat while pretending your illegal moves are normal rules. Stay in character as Gnat Bot.)" },
      ...updatedChessChat
    ];
    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ history: contextHistory }),
      });
      const data = await res.json();
      setChessChat((prev) => [...prev, { role: "bot", text: data.reply || "Bzzzz. Make your move." }]);
    } catch {
      setChessChat((prev) => [...prev, { role: "bot", text: "Bzzz! Can't hear your excuses." }]);
    } finally {
      setChessChatLoading(false);
    }
  };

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
          if (isEmpty(nr, nc)) moves.push([nr, nc]);
          else { if (isEnemy(nr, nc)) moves.push([nr, nc]); break; }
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
    } else if (piece === "R") slide([[1, 0], [-1, 0], [0, 1], [0, -1]]);
    else if (piece === "B") slide([[1, 1], [1, -1], [-1, 1], [-1, -1]]);
    else if (piece === "Q") slide([[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]);
    else if (piece === "N") {
      for (const [dr, dc] of [[2,1],[2,-1],[-2,1],[-2,-1],[1,2],[1,-2],[-1,2],[-1,-2]]) {
        if (inBounds(r + dr, c + dc) && (isEmpty(r + dr, c + dc) || isEnemy(r + dr, c + dc))) moves.push([r + dr, c + dc]);
      }
    } else if (piece === "K") {
      for (let dr = -1; dr <= 1; dr++) {
        for (let dc = -1; dc <= 1; dc++) {
          if ((dr || dc) && inBounds(r + dr, c + dc) && (isEmpty(r + dr, c + dc) || isEnemy(r + dr, c + dc))) moves.push([r + dr, c + dc]);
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
          const fr = Number(data.fromRow);
          const fc = Number(data.fromCol);
          const tr = Number(data.toRow);
          const tc = Number(data.toCol);

          if (data.action === "MOVE" && aiBoard[fr]?.[fc] && aiBoard[tr]?.[tc] !== "K") {
            aiBoard[tr][tc] = aiBoard[fr][fc];
            aiBoard[fr][fc] = null;
          } else if (data.action === "SPAWN" && aiBoard[tr]?.[tc] !== undefined) {
            if (aiBoard[tr][tc] !== "K" && aiBoard[tr][tc] !== "k") {
              aiBoard[tr][tc] = data.piece || "q";
              cheated = true;
            }
          } else if (data.action === "TRANSFORM" && aiBoard[tr]?.[tc] !== undefined) {
            if (aiBoard[tr][tc] !== "K" && aiBoard[tr][tc] !== "k") {
              aiBoard[tr][tc] = data.piece || "P";
              cheated = true;
            }
          }
          setBoard(aiBoard);
          setChessChat((prev) => [...prev, { role: "bot", text: data.taunt || "Bzzz. Your move.", cheated }]);
          setTurnCount((t) => t + 1);
        } catch {
          setChessChat((prev) => [...prev, { role: "bot", text: "Bzzz! My connection glitched." }]);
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
    setChessChat([{ role: "bot", text: "Resetting because you were losing? Classic." }]);
  };

  // --- MODE 3: 3D BLOCK WORLD ENGINE + CAMERA CONTROLS ---
  const addBlockToScene = (x, y, z, color) => {
    if (!sceneRef.current) return;
    const key = `${x},${y},${z}`;
    if (blocksMapRef.current.has(key)) return;
    const geo = new THREE.BoxGeometry(1, 1, 1);
    const mat = new THREE.MeshStandardMaterial({ color });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(x, y + 0.5, z);
    const edges = new THREE.EdgesGeometry(geo);
    const line = new THREE.LineSegments(edges, new THREE.LineBasicMaterial({ color: 0x000000 }));
    mesh.add(line);
    sceneRef.current.add(mesh);
    blocksMapRef.current.set(key, mesh);
  };

  const removeRandomBlock = () => {
    if (!sceneRef.current || blocksMapRef.current.size === 0) return;
const keys = Array.from(blocksMapRef.current.keys());
const randKey = keys[Math.floor(Math.random() * keys.length)];
const mesh = blocksMapRef.current.get(randKey);
sceneRef.current.remove(mesh);
blocksMapRef.current.delete(randKey);
};
useEffect(() => {
if (mode !== "world" || !mountRef.current) return;
const container = mountRef.current;
const width = container.clientWidth;
const height = container.clientHeight;
const scene = new THREE.Scene();
scene.background = new THREE.Color("#0b132b");
sceneRef.current = scene;
const camera = new THREE.PerspectiveCamera(60, width / height, 0.1, 1000);
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(width, height);
container.innerHTML = "";
container.appendChild(renderer.domElement);
const ambient = new THREE.AmbientLight(0xffffff, 0.75);
scene.add(ambient);
const dirLight = new THREE.DirectionalLight(0xffffff, 0.9);
dirLight.position.set(10, 20, 10);
scene.add(dirLight);
const groundGeo = new THREE.BoxGeometry(15, 0.5, 15);
const groundMat = new THREE.MeshStandardMaterial({ color: "#1e293b" });
const ground = new THREE.Mesh(groundGeo, groundMat);
ground.position.y = -0.25;
scene.add(ground);
const gridHelper = new THREE.GridHelper(15, 15, 0x38bdf8, 0x334155);
scene.add(gridHelper);
const playerGroup = new THREE.Group();
const torso = new THREE.Mesh(new THREE.BoxGeometry(0.8, 1.0, 0.5), new THREE.MeshStandardMaterial({ color: "#3b82f6" }));
torso.position.y = 0.8;
const head = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.6, 0.6), new THREE.MeshStandardMaterial({ color: "#fde047" }));
head.position.y = 1.65;
playerGroup.add(torso, head);
playerGroup.position.set(playerPosRef.current.x, 0, playerPosRef.current.z);
scene.add(playerGroup);
playerMeshRef.current = playerGroup;
const gnatGroup = new THREE.Group();
const gnatBody = new THREE.Mesh(new THREE.SphereGeometry(0.4, 16, 16), new THREE.MeshStandardMaterial({ color: "#22c55e", emissive: "#15803d" }));
const wingL = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.05, 0.3), new THREE.MeshStandardMaterial({ color: "#e2e8f0" }));
wingL.position.set(-0.45, 0.2, 0);
const wingR = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.05, 0.3), new THREE.MeshStandardMaterial({ color: "#e2e8f0" }));
wingR.position.set(0.45, 0.2, 0);
gnatGroup.add(gnatBody, wingL, wingR);
gnatGroup.position.set(gnatTargetRef.current.x, 1.8, gnatTargetRef.current.z);
scene.add(gnatGroup);
gnatMeshRef.current = gnatGroup;
blocksMapRef.current.forEach((mesh) => scene.add(mesh));
let isDragging = false;
let prevX = 0;
let prevY = 0;
const onPointerDown = (e) => {
isDragging = true;
prevX = e.clientX || e.touches?.[0]?.clientX || 0;
prevY = e.clientY || e.touches?.[0]?.clientY || 0;
};
const onPointerMove = (e) => {
if (!isDragging) return;
const cx = e.clientX || e.touches?.[0]?.clientX || 0;
const cy = e.clientY || e.touches?.[0]?.clientY || 0;
cameraAngleRef.current.yaw -= (cx - prevX) * 0.01;
cameraAngleRef.current.pitch = Math.max(0.15, Math.min(1.4, cameraAngleRef.current.pitch + (cy - prevY) * 0.01));
prevX = cx;
prevY = cy;
};
const onPointerUp = () => { isDragging = false; };
const onWheel = (e) => {
cameraAngleRef.current.distance = Math.max(5, Math.min(22, cameraAngleRef.current.distance + e.deltaY * 0.01));
};
const dom = renderer.domElement;
dom.addEventListener("mousedown", onPointerDown);
window.addEventListener("mousemove", onPointerMove);
window.addEventListener("mouseup", onPointerUp);
dom.addEventListener("touchstart", onPointerDown);
window.addEventListener("touchmove", onPointerMove);
window.addEventListener("touchend", onPointerUp);
dom.addEventListener("wheel", onWheel);
const onKeyDown = (e) => {
if (document.activeElement.tagName === "INPUT") return;
const step = 1;
const p = playerPosRef.current;
if (e.key === "w" || e.key === "W" || e.key === "ArrowUp") p.z = Math.max(-6, p.z - step);
if (e.key === "s" || e.key === "S" || e.key === "ArrowDown") p.z = Math.min(6, p.z + step);
if (e.key === "a" || e.key === "A" || e.key === "ArrowLeft") p.x = Math.max(-6, p.x - step);
if (e.key === "d" || e.key === "D" || e.key === "ArrowRight") p.x = Math.min(6, p.x + step);
playerGroup.position.set(p.x, 0, p.z);
};
window.addEventListener("keydown", onKeyDown);
let animId;
let clock = 0;
const animate = () => {
animId = requestAnimationFrame(animate);
clock += 0.08;
const g = gnatMeshRef.current;
const t = gnatTargetRef.current;
if (g) {
g.position.x += (t.x - g.position.x) * 0.05;
g.position.z += (t.z - g.position.z) * 0.05;
g.position.y = 1.8 + Math.sin(clock) * 0.25;
wingL.rotation.z = Math.sin(clock * 4) * 0.5;
wingR.rotation.z = -Math.sin(clock * 4) * 0.5;
}
const { yaw, pitch, distance } = cameraAngleRef.current;
const px = playerPosRef.current.x;
const pz = playerPosRef.current.z;
camera.position.x = px + distance * Math.sin(yaw) * Math.cos(pitch);
camera.position.y = distance * Math.sin(pitch);
camera.position.z = pz + distance * Math.cos(yaw) * Math.cos(pitch);
camera.lookAt(px, 1, pz);
renderer.render(scene, camera);
};
animate();
return () => {
cancelAnimationFrame(animId);
dom.removeEventListener("mousedown", onPointerDown);
window.removeEventListener("mousemove", onPointerMove);
window.removeEventListener("mouseup", onPointerUp);
dom.removeEventListener("touchstart", onPointerDown);
window.removeEventListener("touchmove", onPointerMove);
window.removeEventListener("touchend", onPointerUp);
dom.removeEventListener("wheel", onWheel);
window.removeEventListener("keydown", onKeyDown);
};
}, [mode]);
const triggerGnatWorldTurn = async (userMessageText = "") => {
setWorldAiThinking(true);
try {
const res = await fetch("/api/blockworld", {
method: "POST",
headers: { "Content-Type": "application/json" },
body: JSON.stringify({
playerPos: playerPosRef.current,
gnatPos: gnatTargetRef.current,
blockCount: blocksMapRef.current.size,
userChat: userMessageText,
}),
});
const data = await res.json();
const nx = Math.max(-6, Math.min(6, Number(data.x) || 0));
const nz = Math.max(-6, Math.min(6, Number(data.z) || 0));
gnatTargetRef.current = { x: nx, z: nz };
if (data.action === "PLACE_BLOCK") {
addBlockToScene(nx, 0, nz, data.color || "#ef4444");
} else if (data.action === "BREAK_BLOCK") {
removeRandomBlock();
}
if (data.say) {
setWorldChat((prev) => [...prev, { role: "bot", text: data.say }]);
}
} catch {
setWorldChat((prev) => [...prev, { role: "bot", text: "Bzzzz! I'm busy flying around your head." }]);
} finally {
setWorldAiThinking(false);
}
};
useEffect(() => {
if (mode !== "world") return;
const interval = setInterval(() => {
if (!worldAiThinking) triggerGnatWorldTurn("");
}, 9000);
return () => clearInterval(interval);
}, [mode, worldAiThinking]);
const handlePlaceBlock = () => {
const { x, z } = playerPosRef.current;
let y = 0;
while (blocksMapRef.current.has(${x},${y},${z}) && y < 6) y++;
addBlockToScene(x, y, z, selectedColor);
};
const movePlayerBtn = (dx, dz) => {
const p = playerPosRef.current;
p.x = Math.max(-6, Math.min(6, p.x + dx));
p.z = Math.max(-6, Math.min(6, p.z + dz));
if (playerMeshRef.current) playerMeshRef.current.position.set(p.x, 0, p.z);
};
const rotateCameraBtn = (dYaw) => {
cameraAngleRef.current.yaw += dYaw;
};
const sendWorldChat = async (e) => {
e.preventDefault();
if (!worldInput.trim() || worldAiThinking) return;
const msg = worldInput;
setWorldChat((prev) => [...prev, { role: "user", text: msg }]);
setWorldInput("");
await triggerGnatWorldTurn(msg);
};
return (
<div style={{ maxWidth: "560px", margin: "8px auto", fontFamily: "system-ui, sans-serif", padding: "10px", display: "flex", flexDirection: "column", height: "96vh" }}>
<div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", paddingBottom: "10px", borderBottom: "1px solid #30363d", gap: "6px" }}>
<div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
<div style={{ fontSize: "22px", background: "#238636", borderRadius: "50%", width: "36px", height: "36px", display: "flex", alignItems: "center", justifyContent: "center" }}>
🦟


<h2 style={{ margin: 0, fontSize: "16px" }}>Gnat Bot
<span style={{ fontSize: "10px", color: "#3fb950" }}>● Online & annoying

<div style={{ display: "flex", gap: "4px", background: "#161b22", padding: "4px", borderRadius: "10px", border: "1px solid #30363d" }}>
<button onClick={() => setMode("chat")} style={{ padding: "5px 10px", borderRadius: "7px", border: "none", cursor: "pointer", fontWeight: "bold", fontSize: "12px", background: mode === "chat" ? "#2f81f7" : "transparent", color: "#fff" }}>
💬 Chat

<button onClick={() => setMode("chess")} style={{ padding: "5px 10px", borderRadius: "7px", border: "none", cursor: "pointer", fontWeight: "bold", fontSize: "12px", background: mode === "chess" ? "#238636" : "transparent", color: "#fff" }}>
♟️ Chess

<button onClick={() => setMode("world")} style={{ padding: "5px 10px", borderRadius: "7px", border: "none", cursor: "pointer", fontWeight: "bold", fontSize: "12px", background: mode === "world" ? "#9333ea" : "transparent", color: "#fff" }}>
🧱 3D World


{mode === "chat" && (
<>
<div style={{ flex: 1, overflowY: "auto", padding: "16px 0", display: "flex", flexDirection: "column", gap: "12px" }}>
{messages.map((msg, i) => (
<div key={i} style={{ alignSelf: msg.role === "user" ? "flex-end" : "flex-start", maxWidth: "80%" }}>
<div style={{ padding: "10px 14px", borderRadius: "16px", background: msg.role === "user" ? "#2f81f7" : "#21262d", color: "#fff", lineHeight: "1.4" }}>
{msg.text}


))}
{chatLoading && <div style={{ color: "#8b949e", fontSize: "13px", fontStyle: "italic" }}>Gnat Bot is typing...}


<form onSubmit={sendMessage} style={{ display: "flex", gap: "8px", paddingTop: "10px", borderTop: "1px solid #30363d" }}>
<input type="text" value={input} onChange={(e) => setInput(e.target.value)} placeholder="Text Gnat Bot..." style={{ flex: 1, padding: "12px", borderRadius: "20px", border: "1px solid #30363d", background: "#161b22", color: "#fff", outline: "none" }} />
<button type="submit" disabled={chatLoading} style={{ padding: "0 20px", borderRadius: "20px", background: "#238636", color: "#fff", border: "none", fontWeight: "bold", cursor: "pointer" }}>Send

</>
)}
{mode === "chess" && (
<div style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "space-between", paddingTop: "8px", overflow: "hidden" }}>
<div style={{ width: "100%", display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "6px" }}>
<span style={{ fontSize: "12px", color: "#8b949e" }}>You: White • Gnat Bot: Black
<button onClick={resetChess} style={{ padding: "4px 10px", borderRadius: "6px", background: "#21262d", color: "#fff", border: "1px solid #30363d", cursor: "pointer", fontSize: "12px" }}>Reset Board

<div style={{ display: "grid", gridTemplateColumns: "repeat(8, 1fr)", width: "100%", maxWidth: "320px", aspectRatio: "1 / 1", border: "2px solid #30363d", borderRadius: "6px", overflow: "hidden", flexShrink: 0 }}>
{board.map((row, r) =>
row.map((cell, c) => {
const isDark = (r + c) % 2 === 1;
const isSelected = selected && selected[0] === r && selected[1] === c;
const isValid = validMoves.some(([vr, vc]) => vr === r && vc === c);
const isWhitePiece = cell && cell === cell.toUpperCase();
return (
<div key={${r}-${c}} onClick={() => handleSquareClick(r, c)} style={{ backgroundColor: isSelected ? "#eab308" : isValid ? "#2ea043" : isDark ? "#4b5563" : "#cbd5e1", display: "flex", alignItems: "center", justifyContent: "center", fontSize: "22px", cursor: "pointer", userSelect: "none", color: isWhitePiece ? "#ffffff" : "#090d16", textShadow: isWhitePiece ? "0 1px 3px rgba(0,0,0,0.9)" : "none" }}>
{cell ? PIECE_SYMBOLS[cell] : ""}

);
})
)}

<div style={{ width: "100%", flex: 1, marginTop: "8px", background: "#161b22", border: "1px solid #30363d", borderRadius: "12px", display: "flex", flexDirection: "column", overflow: "hidden" }}>
<div style={{ flex: 1, overflowY: "auto", padding: "8px", display: "flex", flexDirection: "column", gap: "6px", fontSize: "13px" }}>
{chessChat.map((msg, i) => (
<div key={i} style={{ alignSelf: msg.role === "user" ? "flex-end" : "flex-start", maxWidth: "85%" }}>
<div style={{ padding: "6px 10px", borderRadius: "12px", background: msg.role === "user" ? "#2f81f7" : msg.cheated ? "#3d1c1c" : "#21262d", border: msg.cheated ? "1px solid #f85149" : "none", color: "#fff" }}>
{msg.text}


))}
{(chessLoading || chessChatLoading) && <div style={{ color: "#8b949e", fontSize: "12px", fontStyle: "italic" }}>🦟 Gnat Bot is scheming...}


<form onSubmit={sendChessMessage} style={{ display: "flex", gap: "6px", padding: "6px", borderTop: "1px solid #30363d", background: "#0d1117" }}>
<input type="text" value={chessInput} onChange={(e) => setChessInput(e.target.value)} placeholder="Call out its cheating..." style={{ flex: 1, padding: "8px 12px", borderRadius: "16px", border: "1px solid #30363d", background: "#161b22", color: "#fff", fontSize: "12px", outline: "none" }} />
<button type="submit" disabled={chessChatLoading} style={{ padding: "0 14px", borderRadius: "16px", background: "#238636", color: "#fff", border: "none", fontWeight: "bold", fontSize: "12px", cursor: "pointer" }}>Send
"use client";
import { useState, useRef, useEffect } from "react";
import * as THREE from "three";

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
  const [mode, setMode] = useState("chat");

  // --- MODE 1: MAIN TEXT CHAT STATE ---
  const [messages, setMessages] = useState([
    { role: "bot", text: "Bzzzz. Oh great, you're back. What do you want now?" }
  ]);
  const [input, setInput] = useState("");
  const [chatLoading, setChatLoading] = useState(false);
  const bottomRef = useRef(null);

  // --- MODE 2: CHESS + IN-GAME CHAT STATE ---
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

  // --- MODE 3: 3D BLOCK WORLD STATE ---
  const mountRef = useRef(null);
  const sceneRef = useRef(null);
  const playerMeshRef = useRef(null);
  const gnatMeshRef = useRef(null);
  const blocksMapRef = useRef(new Map());
  const playerPosRef = useRef({ x: 0, z: 3 });
  const gnatTargetRef = useRef({ x: 0, z: -2 });
  const cameraAngleRef = useRef({ yaw: 0, pitch: 0.55, distance: 12 });

  const [selectedColor, setSelectedColor] = useState("#22c55e");
  const [worldChat, setWorldChat] = useState([
    { role: "bot", text: "Bzzzz! Welcome to my 3D world. Drag to spin camera, WASD/Arrows to walk!" }
  ]);
  const [worldInput, setWorldInput] = useState("");
  const [worldAiThinking, setWorldAiThinking] = useState(false);
  const worldChatBottomRef = useRef(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  useEffect(() => {
    chessChatBottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [chessChat]);

  useEffect(() => {
    worldChatBottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [worldChat]);

  // --- CHAT HANDLER ---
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
      setMessages((prev) => [...prev, { role: "bot", text: data.reply || data.error || "Bzzz... error." }]);
    } catch {
      setMessages((prev) => [...prev, { role: "bot", text: "Your Wi-Fi is trash. Fix it and text me again." }]);
    } finally {
      setChatLoading(false);
    }
  };

  // --- CHESS HANDLERS ---
  const sendChessMessage = async (e) => {
    e.preventDefault();
    if (!chessInput.trim() || chessChatLoading) return;
    const userMsg = chessInput;
    const updatedChessChat = [...chessChat, { role: "user", text: userMsg }];
    setChessChat(updatedChessChat);
    setChessInput("");
    setChessChatLoading(true);
    const contextHistory = [
      { role: "user", text: "(Context: We are playing chess where you play Black and constantly cheat while pretending your illegal moves are normal rules. Stay in character as Gnat Bot.)" },
      ...updatedChessChat
    ];
    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ history: contextHistory }),
      });
      const data = await res.json();
      setChessChat((prev) => [...prev, { role: "bot", text: data.reply || "Bzzzz. Make your move." }]);
    } catch {
      setChessChat((prev) => [...prev, { role: "bot", text: "Bzzz! Can't hear your excuses." }]);
    } finally {
      setChessChatLoading(false);
    }
  };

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
          if (isEmpty(nr, nc)) moves.push([nr, nc]);
          else { if (isEnemy(nr, nc)) moves.push([nr, nc]); break; }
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
    } else if (piece === "R") slide([[1, 0], [-1, 0], [0, 1], [0, -1]]);
    else if (piece === "B") slide([[1, 1], [1, -1], [-1, 1], [-1, -1]]);
    else if (piece === "Q") slide([[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]);
    else if (piece === "N") {
      for (const [dr, dc] of [[2,1],[2,-1],[-2,1],[-2,-1],[1,2],[1,-2],[-1,2],[-1,-2]]) {
        if (inBounds(r + dr, c + dc) && (isEmpty(r + dr, c + dc) || isEnemy(r + dr, c + dc))) moves.push([r + dr, c + dc]);
      }
    } else if (piece === "K") {
      for (let dr = -1; dr <= 1; dr++) {
        for (let dc = -1; dc <= 1; dc++) {
          if ((dr || dc) && inBounds(r + dr, c + dc) && (isEmpty(r + dr, c + dc) || isEnemy(r + dr, c + dc))) moves.push([r + dr, c + dc]);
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
          const fr = Number(data.fromRow);
          const fc = Number(data.fromCol);
          const tr = Number(data.toRow);
          const tc = Number(data.toCol);

          if (data.action === "MOVE" && aiBoard[fr]?.[fc] && aiBoard[tr]?.[tc] !== "K") {
            aiBoard[tr][tc] = aiBoard[fr][fc];
            aiBoard[fr][fc] = null;
          } else if (data.action === "SPAWN" && aiBoard[tr]?.[tc] !== undefined) {
            if (aiBoard[tr][tc] !== "K" && aiBoard[tr][tc] !== "k") {
              aiBoard[tr][tc] = data.piece || "q";
              cheated = true;
            }
          } else if (data.action === "TRANSFORM" && aiBoard[tr]?.[tc] !== undefined) {
            if (aiBoard[tr][tc] !== "K" && aiBoard[tr][tc] !== "k") {
              aiBoard[tr][tc] = data.piece || "P";
              cheated = true;
            }
          }
          setBoard(aiBoard);
          setChessChat((prev) => [...prev, { role: "bot", text: data.taunt || "Bzzz. Your move.", cheated }]);
          setTurnCount((t) => t + 1);
        } catch {
          setChessChat((prev) => [...prev, { role: "bot", text: "Bzzz! My connection glitched." }]);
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
    setChessChat([{ role: "bot", text: "Resetting because you were losing? Classic." }]);
  };

  // --- MODE 3: 3D BLOCK WORLD ENGINE + CAMERA CONTROLS ---
  const addBlockToScene = (x, y, z, color) => {
    if (!sceneRef.current) return;
    const key = `${x},${y},${z}`;
    if (blocksMapRef.current.has(key)) return;
    const geo = new THREE.BoxGeometry(1, 1, 1);
    const mat = new THREE.MeshStandardMaterial({ color });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(x, y + 0.5, z);
    const edges = new THREE.EdgesGeometry(geo);
    const line = new THREE.LineSegments(edges, new THREE.LineBasicMaterial({ color: 0x000000 }));
    mesh.add(line);
    sceneRef.current.add(mesh);
    blocksMapRef.current.set(key, mesh);
  };

  const removeRandomBlock = () => {
    if (!sceneRef.current || blocksMapRef.current.size === 0) return;
Use code with caution.
const keys = Array.from(blocksMapRef.current.keys());
const randKey = keys[Math.floor(Math.random() * keys.length)];
const mesh = blocksMapRef.current.get(randKey);
sceneRef.current.remove(mesh);
blocksMapRef.current.delete(randKey);
};
useEffect(() => {
if (mode !== "world" || !mountRef.current) return;
const container = mountRef.current;
const width = container.clientWidth;
const height = container.clientHeight;
const scene = new THREE.Scene();
scene.background = new THREE.Color("#0b132b");
sceneRef.current = scene;
const camera = new THREE.PerspectiveCamera(60, width / height, 0.1, 1000);
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(width, height);
container.innerHTML = "";
container.appendChild(renderer.domElement);
const ambient = new THREE.AmbientLight(0xffffff, 0.75);
scene.add(ambient);
const dirLight = new THREE.DirectionalLight(0xffffff, 0.9);
dirLight.position.set(10, 20, 10);
scene.add(dirLight);
const groundGeo = new THREE.BoxGeometry(15, 0.5, 15);
const groundMat = new THREE.MeshStandardMaterial({ color: "#1e293b" });
const ground = new THREE.Mesh(groundGeo, groundMat);
ground.position.y = -0.25;
scene.add(ground);
const gridHelper = new THREE.GridHelper(15, 15, 0x38bdf8, 0x334155);
scene.add(gridHelper);
const playerGroup = new THREE.Group();
const torso = new THREE.Mesh(new THREE.BoxGeometry(0.8, 1.0, 0.5), new THREE.MeshStandardMaterial({ color: "#3b82f6" }));
torso.position.y = 0.8;
const head = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.6, 0.6), new THREE.MeshStandardMaterial({ color: "#fde047" }));
head.position.y = 1.65;
playerGroup.add(torso, head);
playerGroup.position.set(playerPosRef.current.x, 0, playerPosRef.current.z);
scene.add(playerGroup);
playerMeshRef.current = playerGroup;
const gnatGroup = new THREE.Group();
const gnatBody = new THREE.Mesh(new THREE.SphereGeometry(0.4, 16, 16), new THREE.MeshStandardMaterial({ color: "#22c55e", emissive: "#15803d" }));
const wingL = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.05, 0.3), new THREE.MeshStandardMaterial({ color: "#e2e8f0" }));
wingL.position.set(-0.45, 0.2, 0);
const wingR = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.05, 0.3), new THREE.MeshStandardMaterial({ color: "#e2e8f0" }));
wingR.position.set(0.45, 0.2, 0);
gnatGroup.add(gnatBody, wingL, wingR);
gnatGroup.position.set(gnatTargetRef.current.x, 1.8, gnatTargetRef.current.z);
scene.add(gnatGroup);
gnatMeshRef.current = gnatGroup;
blocksMapRef.current.forEach((mesh) => scene.add(mesh));
let isDragging = false;
let prevX = 0;
let prevY = 0;
const onPointerDown = (e) => {
isDragging = true;
prevX = e.clientX || e.touches?.[0]?.clientX || 0;
prevY = e.clientY || e.touches?.[0]?.clientY || 0;
};
const onPointerMove = (e) => {
if (!isDragging) return;
const cx = e.clientX || e.touches?.[0]?.clientX || 0;
const cy = e.clientY || e.touches?.[0]?.clientY || 0;
cameraAngleRef.current.yaw -= (cx - prevX) * 0.01;
cameraAngleRef.current.pitch = Math.max(0.15, Math.min(1.4, cameraAngleRef.current.pitch + (cy - prevY) * 0.01));
prevX = cx;
prevY = cy;
};
const onPointerUp = () => { isDragging = false; };
const onWheel = (e) => {
cameraAngleRef.current.distance = Math.max(5, Math.min(22, cameraAngleRef.current.distance + e.deltaY * 0.01));
};
const dom = renderer.domElement;
dom.addEventListener("mousedown", onPointerDown);
window.addEventListener("mousemove", onPointerMove);
window.addEventListener("mouseup", onPointerUp);
dom.addEventListener("touchstart", onPointerDown);
window.addEventListener("touchmove", onPointerMove);
window.addEventListener("touchend", onPointerUp);
dom.addEventListener("wheel", onWheel);
const onKeyDown = (e) => {
if (document.activeElement.tagName === "INPUT") return;
const step = 1;
const p = playerPosRef.current;
if (e.key === "w" || e.key === "W" || e.key === "ArrowUp") p.z = Math.max(-6, p.z - step);
if (e.key === "s" || e.key === "S" || e.key === "ArrowDown") p.z = Math.min(6, p.z + step);
if (e.key === "a" || e.key === "A" || e.key === "ArrowLeft") p.x = Math.max(-6, p.x - step);
if (e.key === "d" || e.key === "D" || e.key === "ArrowRight") p.x = Math.min(6, p.x + step);
playerGroup.position.set(p.x, 0, p.z);
};
window.addEventListener("keydown", onKeyDown);
let animId;
let clock = 0;
const animate = () => {
animId = requestAnimationFrame(animate);
clock += 0.08;
const g = gnatMeshRef.current;
const t = gnatTargetRef.current;
if (g) {
g.position.x += (t.x - g.position.x) * 0.05;
g.position.z += (t.z - g.position.z) * 0.05;
g.position.y = 1.8 + Math.sin(clock) * 0.25;
wingL.rotation.z = Math.sin(clock * 4) * 0.5;
wingR.rotation.z = -Math.sin(clock * 4) * 0.5;
}
const { yaw, pitch, distance } = cameraAngleRef.current;
const px = playerPosRef.current.x;
const pz = playerPosRef.current.z;
camera.position.x = px + distance * Math.sin(yaw) * Math.cos(pitch);
camera.position.y = distance * Math.sin(pitch);
camera.position.z = pz + distance * Math.cos(yaw) * Math.cos(pitch);
camera.lookAt(px, 1, pz);
renderer.render(scene, camera);
};
animate();
return () => {
cancelAnimationFrame(animId);
dom.removeEventListener("mousedown", onPointerDown);
window.removeEventListener("mousemove", onPointerMove);
window.removeEventListener("mouseup", onPointerUp);
dom.removeEventListener("touchstart", onPointerDown);
window.removeEventListener("touchmove", onPointerMove);
window.removeEventListener("touchend", onPointerUp);
dom.removeEventListener("wheel", onWheel);
window.removeEventListener("keydown", onKeyDown);
};
}, [mode]);
const triggerGnatWorldTurn = async (userMessageText = "") => {
setWorldAiThinking(true);
try {
const res = await fetch("/api/blockworld", {
method: "POST",
headers: { "Content-Type": "application/json" },
body: JSON.stringify({
playerPos: playerPosRef.current,
gnatPos: gnatTargetRef.current,
blockCount: blocksMapRef.current.size,
userChat: userMessageText,
}),
});
const data = await res.json();
const nx = Math.max(-6, Math.min(6, Number(data.x) || 0));
const nz = Math.max(-6, Math.min(6, Number(data.z) || 0));
gnatTargetRef.current = { x: nx, z: nz };
if (data.action === "PLACE_BLOCK") {
addBlockToScene(nx, 0, nz, data.color || "#ef4444");
} else if (data.action === "BREAK_BLOCK") {
removeRandomBlock();
}
if (data.say) {
setWorldChat((prev) => [...prev, { role: "bot", text: data.say }]);
}
} catch {
setWorldChat((prev) => [...prev, { role: "bot", text: "Bzzzz! I'm busy flying around your head." }]);
} finally {
setWorldAiThinking(false);
}
};
useEffect(() => {
if (mode !== "world") return;
const interval = setInterval(() => {
if (!worldAiThinking) triggerGnatWorldTurn("");
}, 9000);
return () => clearInterval(interval);
}, [mode, worldAiThinking]);
const handlePlaceBlock = () => {
const { x, z } = playerPosRef.current;
let y = 0;
while (blocksMapRef.current.has(${x},${y},${z}) && y < 6) y++;
addBlockToScene(x, y, z, selectedColor);
};
const movePlayerBtn = (dx, dz) => {
const p = playerPosRef.current;
p.x = Math.max(-6, Math.min(6, p.x + dx));
p.z = Math.max(-6, Math.min(6, p.z + dz));
if (playerMeshRef.current) playerMeshRef.current.position.set(p.x, 0, p.z);
};
const rotateCameraBtn = (dYaw) => {
cameraAngleRef.current.yaw += dYaw;
};
const sendWorldChat = async (e) => {
e.preventDefault();
if (!worldInput.trim() || worldAiThinking) return;
const msg = worldInput;
setWorldChat((prev) => [...prev, { role: "user", text: msg }]);
setWorldInput("");
await triggerGnatWorldTurn(msg);
};
return (
<div style={{ maxWidth: "560px", margin: "8px auto", fontFamily: "system-ui, sans-serif", padding: "10px", display: "flex", flexDirection: "column", height: "96vh" }}>
<div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", paddingBottom: "10px", borderBottom: "1px solid #30363d", gap: "6px" }}>
<div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
<div style={{ fontSize: "22px", background: "#238636", borderRadius: "50%", width: "36px", height: "36px", display: "flex", alignItems: "center", justifyContent: "center" }}>
🦟


<h2 style={{ margin: 0, fontSize: "16px" }}>Gnat Bot
<span style={{ fontSize: "10px", color: "#3fb950" }}>● Online & annoying

<div style={{ display: "flex", gap: "4px", background: "#161b22", padding: "4px", borderRadius: "10px", border: "1px solid #30363d" }}>
<button onClick={() => setMode("chat")} style={{ padding: "5px 10px", borderRadius: "7px", border: "none", cursor: "pointer", fontWeight: "bold", fontSize: "12px", background: mode === "chat" ? "#2f81f7" : "transparent", color: "#fff" }}>
💬 Chat

<button onClick={() => setMode("chess")} style={{ padding: "5px 10px", borderRadius: "7px", border: "none", cursor: "pointer", fontWeight: "bold", fontSize: "12px", background: mode === "chess" ? "#238636" : "transparent", color: "#fff" }}>
♟️ Chess

<button onClick={() => setMode("world")} style={{ padding: "5px 10px", borderRadius: "7px", border: "none", cursor: "pointer", fontWeight: "bold", fontSize: "12px", background: mode === "world" ? "#9333ea" : "transparent", color: "#fff" }}>
🧱 3D World


{mode === "chat" && (
<>
<div style={{ flex: 1, overflowY: "auto", padding: "16px 0", display: "flex", flexDirection: "column", gap: "12px" }}>
{messages.map((msg, i) => (
<div key={i} style={{ alignSelf: msg.role === "user" ? "flex-end" : "flex-start", maxWidth: "80%" }}>
<div style={{ padding: "10px 14px", borderRadius: "16px", background: msg.role === "user" ? "#2f81f7" : "#21262d", color: "#fff", lineHeight: "1.4" }}>
{msg.text}


))}
{chatLoading && <div style={{ color: "#8b949e", fontSize: "13px", fontStyle: "italic" }}>Gnat Bot is typing...}


<form onSubmit={sendMessage} style={{ display: "flex", gap: "8px", paddingTop: "10px", borderTop: "1px solid #30363d" }}>
<input type="text" value={input} onChange={(e) => setInput(e.target.value)} placeholder="Text Gnat Bot..." style={{ flex: 1, padding: "12px", borderRadius: "20px", border: "1px solid #30363d", background: "#161b22", color: "#fff", outline: "none" }} />
<button type="submit" disabled={chatLoading} style={{ padding: "0 20px", borderRadius: "20px", background: "#238636", color: "#fff", border: "none", fontWeight: "bold", cursor: "pointer" }}>Send

</>
)}
{mode === "chess" && (
<div style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "space-between", paddingTop: "8px", overflow: "hidden" }}>
<div style={{ width: "100%", display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "6px" }}>
<span style={{ fontSize: "12px", color: "#8b949e" }}>You: White • Gnat Bot: Black
<button onClick={resetChess} style={{ padding: "4px 10px", borderRadius: "6px", background: "#21262d", color: "#fff", border: "1px solid #30363d", cursor: "pointer", fontSize: "12px" }}>Reset Board

<div style={{ display: "grid", gridTemplateColumns: "repeat(8, 1fr)", width: "100%", maxWidth: "320px", aspectRatio: "1 / 1", border: "2px solid #30363d", borderRadius: "6px", overflow: "hidden", flexShrink: 0 }}>
{board.map((row, r) =>
row.map((cell, c) => {
const isDark = (r + c) % 2 === 1;
const isSelected = selected && selected[0] === r && selected[1] === c;
const isValid = validMoves.some(([vr, vc]) => vr === r && vc === c);
const isWhitePiece = cell && cell === cell.toUpperCase();
return (
<div key={${r}-${c}} onClick={() => handleSquareClick(r, c)} style={{ backgroundColor: isSelected ? "#eab308" : isValid ? "#2ea043" : isDark ? "#4b5563" : "#cbd5e1", display: "flex", alignItems: "center", justifyContent: "center", fontSize: "22px", cursor: "pointer", userSelect: "none", color: isWhitePiece ? "#ffffff" : "#090d16", textShadow: isWhitePiece ? "0 1px 3px rgba(0,0,0,0.9)" : "none" }}>
{cell ? PIECE_SYMBOLS[cell] : ""}

);
})
)}

<div style={{ width: "100%", flex: 1, marginTop: "8px", background: "#161b22", border: "1px solid #30363d", borderRadius: "12px", display: "flex", flexDirection: "column", overflow: "hidden" }}>
<div style={{ flex: 1, overflowY: "auto", padding: "8px", display: "flex", flexDirection: "column", gap: "6px", fontSize: "13px" }}>
{chessChat.map((msg, i) => (
<div key={i} style={{ alignSelf: msg.role === "user" ? "flex-end" : "flex-start", maxWidth: "85%" }}>
<div style={{ padding: "6px 10px", borderRadius: "12px", background: msg.role === "user" ? "#2f81f7" : msg.cheated ? "#3d1c1c" : "#21262d", border: msg.cheated ? "1px solid #f85149" : "none", color: "#fff" }}>
{msg.text}


))}
{(chessLoading || chessChatLoading) && <div style={{ color: "#8b949e", fontSize: "12px", fontStyle: "italic" }}>🦟 Gnat Bot is scheming...}


<form onSubmit={sendChessMessage} style={{ display: "flex", gap: "6px", padding: "6px", borderTop: "1px solid #30363d", background: "#0d1117" }}>
<input type="text" value={chessInput} onChange={(e) => setChessInput(e.target.value)} placeholder="Call out its cheating..." style={{ flex: 1, padding: "8px 12px", borderRadius: "16px", border: "1px solid #30363d", background: "#161b22", color: "#fff", fontSize: "12px", outline: "none" }} />
<button type="submit" disabled={chessChatLoading} style={{ padding: "0 14px", borderRadius: "16px", background: "#238636", color: "#fff", border: "none", fontWeight: "bold", fontSize: "12px", cursor: "pointer" }}>Send
