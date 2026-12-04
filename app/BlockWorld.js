"use client";
import { useState, useRef, useEffect } from "react";
import * as THREE from "three";

export default function BlockWorld() {
  const mountRef = useRef(null);
  const sceneRef = useRef(null);
  const playerRef = useRef(null);
  const gnatRef = useRef(null);
  const blocksRef = useRef(new Map());
  const pPos = useRef({ x: 0, z: 3 });
  const gTarget = useRef({ x: 0, z: -2 });
  const camAngle = useRef({ yaw: 0, pitch: 0.55, dist: 12 });

  const [color, setColor] = useState("#22c55e");
  const [chat, setChat] = useState([{ role: "bot", text: "Bzzzz! Welcome to my 3D world. Drag to spin camera, WASD/Arrows to walk!" }]);
  const [input, setInput] = useState("");
  const [thinking, setThinking] = useState(false);
  const endRef = useRef(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [chat]);

  const addBlock = (x, y, z, col) => {
    if (!sceneRef.current) return;
    const key = x + "," + y + "," + z;
    if (blocksRef.current.has(key)) return;
    const geo = new THREE.BoxGeometry(1, 1, 1);
    const mesh = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: col }));
    mesh.position.set(x, y + 0.5, z);
    mesh.add(new THREE.LineSegments(new THREE.EdgesGeometry(geo), new THREE.LineBasicMaterial({ color: 0x000000 })));
    sceneRef.current.add(mesh);
    blocksRef.current.set(key, mesh);
  };

  const removeBlock = () => {
    if (!sceneRef.current || blocksRef.current.size === 0) return;
    const keys = Array.from(blocksRef.current.keys());
    const k = keys[Math.floor(Math.random() * keys.length)];
    sceneRef.current.remove(blocksRef.current.get(k));
    blocksRef.current.delete(k);
  };

  useEffect(() => {
    const box = mountRef.current;
    if (!box) return;
    const scene = new THREE.Scene();
    scene.background = new THREE.Color("#0b132b");
    sceneRef.current = scene;

    const camera = new THREE.PerspectiveCamera(60, box.clientWidth / box.clientHeight, 0.1, 1000);
    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(box.clientWidth, box.clientHeight);
    box.innerHTML = "";
    box.appendChild(renderer.domElement);

    scene.add(new THREE.AmbientLight(0xffffff, 0.8));
    const sun = new THREE.DirectionalLight(0xffffff, 0.9);
    sun.position.set(10, 20, 10);
    scene.add(sun);

    const ground = new THREE.Mesh(new THREE.BoxGeometry(15, 0.5, 15), new THREE.MeshStandardMaterial({ color: "#1e293b" }));
    ground.position.y = -0.25;
    scene.add(ground, new THREE.GridHelper(15, 15, 0x38bdf8, 0x334155));

    const player = new THREE.Group();
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.8, 1, 0.5), new THREE.MeshStandardMaterial({ color: "#3b82f6" }));
    body.position.y = 0.8;
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.6, 0.6), new THREE.MeshStandardMaterial({ color: "#fde047" }));
    head.position.y = 1.65;
    player.add(body, head);
    player.position.set(pPos.current.x, 0, pPos.current.z);
    scene.add(player);
    playerRef.current = player;

    const gnat = new THREE.Group();
    const gBody = new THREE.Mesh(new THREE.SphereGeometry(0.4, 16, 16), new THREE.MeshStandardMaterial({ color: "#22c55e", emissive: "#15803d" }));
    const wL = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.05, 0.3), new THREE.MeshStandardMaterial({ color: "#e2e8f0" }));
    wL.position.set(-0.45, 0.2, 0);
    const wR = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.05, 0.3), new THREE.MeshStandardMaterial({ color: "#e2e8f0" }));
    wR.position.set(0.45, 0.2, 0);
    gnat.add(gBody, wL, wR);
    gnat.position.set(gTarget.current.x, 1.8, gTarget.current.z);
    scene.add(gnat);
    gnatRef.current = gnat;

    blocksRef.current.forEach((m) => scene.add(m));
    let drag = false, px = 0, py = 0;
    const down = (e) => { drag = true; px = e.clientX || e.touches?.[0]?.clientX || 0; py = e.clientY || e.touches?.[0]?.clientY || 0; };
    const move = (e) => {
      if (!drag) return;
      const cx = e.clientX || e.touches?.[0]?.clientX || 0;
      const cy = e.clientY || e.touches?.[0]?.clientY || 0;
      camAngle.current.yaw -= (cx - px) * 0.01;
      camAngle.current.pitch = Math.max(0.15, Math.min(1.4, camAngle.current.pitch + (cy - py) * 0.01));
      px = cx; py = cy;
    };
    const up = () => { drag = false; };
    const wheel = (e) => { camAngle.current.dist = Math.max(5, Math.min(22, camAngle.current.dist + e.deltaY * 0.01)); };
    const key = (e) => {
      if (document.activeElement.tagName === "INPUT") return;
      const p = pPos.current;
      if (e.key === "w" || e.key === "W" || e.key === "ArrowUp") p.z = Math.max(-6, p.z - 1);
      if (e.key === "s" || e.key === "S" || e.key === "ArrowDown") p.z = Math.min(6, p.z + 1);
      if (e.key === "a" || e.key === "A" || e.key === "ArrowLeft") p.x = Math.max(-6, p.x - 1);
      if (e.key === "d" || e.key === "D" || e.key === "ArrowRight") p.x = Math.min(6, p.x + 1);
      player.position.set(p.x, 0, p.z);
    };

    const dom = renderer.domElement;
    dom.addEventListener("mousedown", down);
    window.addEventListener("mousemove", move);
    window.addEventListener("mouseup", up);
    dom.addEventListener("touchstart", down);
    window.addEventListener("touchmove", move);
    window.addEventListener("touchend", up);
    dom.addEventListener("wheel", wheel);
    window.addEventListener("keydown", key);

    let id, t = 0;
    const loop = () => {
      id = requestAnimationFrame(loop);
      t += 0.08;
      gnat.position.x += (gTarget.current.x - gnat.position.x) * 0.05;
      gnat.position.z += (gTarget.current.z - gnat.position.z) * 0.05;
      gnat.position.y = 1.8 + Math.sin(t) * 0.25;
      wL.rotation.z = Math.sin(t * 4) * 0.5;
      wR.rotation.z = -Math.sin(t * 4) * 0.5;

      const { yaw, pitch, dist } = camAngle.current;
      camera.position.set(
        pPos.current.x + dist * Math.sin(yaw) * Math.cos(pitch),
        dist * Math.sin(pitch),
        pPos.current.z + dist * Math.cos(yaw) * Math.cos(pitch)
      );
      camera.lookAt(pPos.current.x, 1, pPos.current.z);
      renderer.render(scene, camera);
    };
    loop();

    return () => {
      cancelAnimationFrame(id);
      dom.removeEventListener("mousedown", down);
      window.removeEventListener("mousemove", move);
      window.removeEventListener("mouseup", up);
      dom.removeEventListener("touchstart", down);
      window.removeEventListener("touchmove", move);
      window.removeEventListener("touchend", up);
      dom.removeEventListener("wheel", wheel);
      window.removeEventListener("keydown", key);
    };
  }, []);

  const aiTurn = async (msg = "") => {
    setThinking(true);
    try {
      const res = await fetch("/api/blockworld", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ playerPos: pPos.current, gnatPos: gTarget.current, blockCount: blocksRef.current.size, userChat: msg }),
      });
      const data = await res.json();
      const nx = Math.max(-6, Math.min(6, Number(data.x) || 0));
      const nz = Math.max(-6, Math.min(6, Number(data.z) || 0));
      gTarget.current = { x: nx, z: nz };
      if (data.action === "PLACE_BLOCK") addBlock(nx, 0, nz, data.color || "#ef4444");
      else if (data.action === "BREAK_BLOCK") removeBlock();
      if (data.say) setChat((p) => [...p, { role: "bot", text: data.say }]);
    } catch {
      setChat((p) => [...p, { role: "bot", text: "Bzzzz! Busy flying around your head." }]);
    } finally {
      setThinking(false);
    }
  };

  useEffect(() => {
    const timer = setInterval(() => { if (!thinking) aiTurn(""); }, 9000);
    return () => clearInterval(timer);
  }, [thinking]);

  const placeHere = () => {
    const { x, z } = pPos.current;
    let y = 0;
    while (blocksRef.current.has(x + "," + y + "," + z) && y < 6) y++;
    addBlock(x, y, z, color);
  };

  const stepPlayer = (dx, dz) => {
    pPos.current.x = Math.max(-6, Math.min(6, pPos.current.x + dx));
    pPos.current.z = Math.max(-6, Math.min(6, pPos.current.z + dz));
    if (playerRef.current) playerRef.current.position.set(pPos.current.x, 0, pPos.current.z);
  };

  const sendMsg = async (e) => {
    e.preventDefault();
    if (!input.trim() || thinking) return;
    const m = input;
    setChat((p) => [...p, { role: "user", text: m }]);
    setInput("");
    await aiTurn(m);
  };

  return (
    <div style={{ flex: 1, display: "flex", flexDirection: "column", paddingTop: "8px", overflow: "hidden" }}>
      <div ref={mountRef} style={{ width: "100%", height: "250px", borderRadius: "10px", overflow: "hidden", border: "1px solid #30363d", cursor: "grab", flexShrink: 0 }} />
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "8px 0", gap: "4px", flexWrap: "wrap" }}>
        <div style={{ display: "flex", gap: "4px" }}>
          <button onClick={() => { camAngle.current.yaw -= 0.4; }} style={{ padding: "5px 8px", borderRadius: "6px", background: "#21262d", color: "#fff", border: "1px solid #30363d", fontSize: "11px", cursor: "pointer" }}>↺ Cam</button>
          <button onClick={() => { camAngle.current.yaw += 0.4; }} style={{ padding: "5px 8px", borderRadius: "6px", background: "#21262d", color: "#fff", border: "1px solid #30363d", fontSize: "11px", cursor: "pointer" }}>↻ Cam</button>
        </div>
        <div style={{ display: "flex", gap: "4px" }}>
          <button onClick={() => stepPlayer(0, -1)} style={{ padding: "5px 9px", borderRadius: "6px", background: "#21262d", color: "#fff", border: "1px solid #30363d", fontSize: "12px", cursor: "pointer" }}>↑</button>
          <button onClick={() => stepPlayer(-1, 0)} style={{ padding: "5px 9px", borderRadius: "6px", background: "#21262d", color: "#fff", border: "1px solid #30363d", fontSize: "12px", cursor: "pointer" }}>←</button>
          <button onClick={() => stepPlayer(0, 1)} style={{ padding: "5px 9px", borderRadius: "6px", background: "#21262d", color: "#fff", border: "1px solid #30363d", fontSize: "12px", cursor: "pointer" }}>↓</button>
          <button onClick={() => stepPlayer(1, 0)} style={{ padding: "5px 9px", borderRadius: "6px", background: "#21262d", color: "#fff", border: "1px solid #30363d", fontSize: "12px", cursor: "pointer" }}>→</button>
        </div>
        <div style={{ display: "flex", gap: "4px", alignItems: "center" }}>
          {["#22c55e", "#3b82f6", "#eab308", "#ef4444"].map((c) => (
            <div key={c} onClick={() => setColor(c)} style={{ width: "18px", height: "18px", borderRadius: "4px", background: c, border: color === c ? "2px solid #fff" : "none", cursor: "pointer" }} />
          ))}
          <button onClick={placeHere} style={{ padding: "5px 10px", borderRadius: "6px", background: "#9333ea", color: "#fff", border: "none", fontWeight: "bold", fontSize: "11px", cursor: "pointer" }}>+ Block</button>
        </div>
      </div>
      <div style={{ width: "100%", flex: 1, background: "#161b22", border: "1px solid #30363d", borderRadius: "12px", display: "flex", flexDirection: "column", overflow: "hidden" }}>
        <div style={{ flex: 1, overflowY: "auto", padding: "8px", display: "flex", flexDirection: "column", gap: "6px", fontSize: "12px" }}>
          {chat.map((m, i) => (
            <div key={i} style={{ alignSelf: m.role === "user" ? "flex-end" : "flex-start", maxWidth: "85%", padding: "6px 10px", borderRadius: "12px", background: m.role === "user" ? "#2f81f7" : "#21262d", color: "#fff" }}>
              {m.text}
            </div>
          ))}
          {thinking && <div style={{ color: "#8b949e", fontSize: "11px" }}>🦟 Gnat Bot is flying & scheming...</div>}
          <div ref={endRef} />
        </div>
        <form onSubmit={sendMsg} style={{ display: "flex", gap: "6px", padding: "6px", borderTop: "1px solid #30363d", background: "#0d1117" }}>
          <input value={input} onChange={(e) => setInput(e.target.value)} placeholder="Talk to Gnat Bot in 3D world..." style={{ flex: 1, padding: "7px 10px", borderRadius: "16px", border: "1px solid #30363d", background: "#161b22", color: "#fff", fontSize: "12px", outline: "none" }} />
          <button type="submit" style={{ padding: "0 12px", borderRadius: "16px", background: "#9333ea", color: "#fff", border: "none", fontWeight: "bold", fontSize: "12px", cursor: "pointer" }}>Send</button>
        </form>
      </div>
    </div>
  );
}
