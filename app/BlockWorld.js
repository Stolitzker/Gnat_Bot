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
  const camAngle = useRef({ yaw: 0, pitch: 0.55, dist: 13 });

  const [color, setColor] = useState("#22c55e");
  const colorRef = useRef("#22c55e");
  const [breakingPct, setBreakingPct] = useState(0);

  const [chatOpen, setChatOpen] = useState(false);
  const [unread, setUnread] = useState(false);
  const [toast, setToast] = useState("Bzzzz! Tap to place, hold to break, drag to spin camera!");
  const [chat, setChat] = useState([{ role: "bot", text: "Bzzzz! Tap to place blocks, hold on a block to break it, drag to spin camera!" }]);
  const [input, setInput] = useState("");
  const [thinking, setThinking] = useState(false);
  const endRef = useRef(null);

  useEffect(() => { colorRef.current = color; }, [color]);
  useEffect(() => {
    if (chatOpen) {
      setUnread(false);
      endRef.current?.scrollIntoView({ behavior: "smooth" });
    }
  }, [chat, chatOpen]);

  const addBlock = (x, y, z, col) => {
    if (!sceneRef.current) return;
    const key = x + "," + y + "," + z;
    if (blocksRef.current.has(key)) return;
    const geo = new THREE.BoxGeometry(1, 1, 1);
    const mesh = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: col }));
    mesh.position.set(x, y + 0.5, z);
    mesh.userData = { isBlock: true, key };
    mesh.add(new THREE.LineSegments(new THREE.EdgesGeometry(geo), new THREE.LineBasicMaterial({ color: 0x000000 })));
    sceneRef.current.add(mesh);
    blocksRef.current.set(key, mesh);
  };

  const removeBlockByKey = (key) => {
    if (!sceneRef.current || !blocksRef.current.has(key)) return;
    sceneRef.current.remove(blocksRef.current.get(key));
    blocksRef.current.delete(key);
  };

  const removeRandomBlock = () => {
    if (blocksRef.current.size === 0) return;
    const keys = Array.from(blocksRef.current.keys());
    removeBlockByKey(keys[Math.floor(Math.random() * keys.length)]);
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
    ground.userData = { isGround: true };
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
    const raycaster = new THREE.Raycaster();
    const mouse = new THREE.Vector2();
    let drag = false, moved = false, brokeOnHold = false;
    let startX = 0, startY = 0, px = 0, py = 0;
    let holdTimer = null, progressTimer = null;

    const getHit = (clientX, clientY) => {
      const rect = renderer.domElement.getBoundingClientRect();
      mouse.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      mouse.y = -((clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(mouse, camera);
      const hits = raycaster.intersectObjects([ground, ...Array.from(blocksRef.current.values())], false);
      return hits[0] || null;
    };

    const clearHold = () => {
      if (holdTimer) clearTimeout(holdTimer);
      if (progressTimer) clearInterval(progressTimer);
      holdTimer = null;
      progressTimer = null;
      setBreakingPct(0);
    };

    const down = (e) => {
      drag = true;
      moved = false;
      brokeOnHold = false;
      startX = px = e.clientX || e.touches?.[0]?.clientX || 0;
      startY = py = e.clientY || e.touches?.[0]?.clientY || 0;

      const hit = getHit(startX, startY);
      if (hit && hit.object.userData?.isBlock) {
        const targetKey = hit.object.userData.key;
        let pct = 0;
        progressTimer = setInterval(() => {
          pct = Math.min(100, pct + 20);
          setBreakingPct(pct);
        }, 85);
        holdTimer = setTimeout(() => {
          removeBlockByKey(targetKey);
          brokeOnHold = true;
          clearHold();
        }, 450);
      }
    };

    const move = (e) => {
      if (!drag) return;
      const cx = e.clientX || e.touches?.[0]?.clientX || 0;
      const cy = e.clientY || e.touches?.[0]?.clientY || 0;
      if (Math.abs(cx - startX) > 6 || Math.abs(cy - startY) > 6) {
        moved = true;
        clearHold();
      }
      camAngle.current.yaw -= (cx - px) * 0.01;
      camAngle.current.pitch = Math.max(0.15, Math.min(1.4, camAngle.current.pitch + (cy - py) * 0.01));
      px = cx; py = cy;
    };

    const up = (e) => {
      clearHold();
      if (drag && !moved && !brokeOnHold) {
        const cx = e.clientX ?? e.changedTouches?.[0]?.clientX;
        const cy = e.clientY ?? e.changedTouches?.[0]?.clientY;
        if (cx !== undefined && cy !== undefined) {
          const hit = getHit(cx, cy);
          if (hit) {
            const pos = hit.point.clone().addScaledVector(hit.face.normal, 0.5);
            const bx = Math.max(-7, Math.min(7, Math.round(pos.x)));
            const by = Math.max(0, Math.min(10, Math.floor(pos.y)));
            const bz = Math.max(-7, Math.min(7, Math.round(pos.z)));
            addBlock(bx, by, bz, colorRef.current);
          }
        }
      }
      drag = false;
    };

    const wheel = (e) => { camAngle.current.dist = Math.max(5, Math.min(24, camAngle.current.dist + e.deltaY * 0.01)); };
    const key = (e) => {
      if (document.activeElement.tagName === "INPUT") return;
      const p = pPos.current;
      if (e.key === "w" || e.key === "W" || e.key === "ArrowUp") p.z = Math.max(-7, p.z - 1);
      if (e.key === "s" || e.key === "S" || e.key === "ArrowDown") p.z = Math.min(7, p.z + 1);
      if (e.key === "a" || e.key === "A" || e.key === "ArrowLeft") p.x = Math.max(-7, p.x - 1);
      if (e.key === "d" || e.key === "D" || e.key === "ArrowRight") p.x = Math.min(7, p.x + 1);
      player.position.set(p.x, 0, p.z);
    };
    const onResize = () => {
      if (!box) return;
      camera.aspect = box.clientWidth / box.clientHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(box.clientWidth, box.clientHeight);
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
    window.addEventListener("resize", onResize);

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
      clearHold();
      cancelAnimationFrame(id);
      dom.removeEventListener("mousedown", down);
      window.removeEventListener("mousemove", move);
      window.removeEventListener("mouseup", up);
      dom.removeEventListener("touchstart", down);
      window.removeEventListener("touchmove", move);
      window.removeEventListener("touchend", up);
      dom.removeEventListener("wheel", wheel);
      window.removeEventListener("keydown", key);
      window.removeEventListener("resize", onResize);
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
      const nx = Math.max(-7, Math.min(7, Number(data.x) || 0));
      const nz = Math.max(-7, Math.min(7, Number(data.z) || 0));
      gTarget.current = { x: nx, z: nz };
      if (data.action === "PLACE_BLOCK") addBlock(nx, 0, nz, data.color || "#ef4444");
      else if (data.action === "BREAK_BLOCK") removeRandomBlock();
      if (data.say) {
        setChat((p) => [...p, { role: "bot", text: data.say }]);
        setToast(data.say);
        if (!chatOpen) setUnread(true);
      }
    } catch {
      setChat((p) => [...p, { role: "bot", text: "Bzzzz! Busy flying around your head." }]);
    } finally {
      setThinking(false);
    }
  };

  useEffect(() => {
    const timer = setInterval(() => { if (!thinking) aiTurn(""); }, 10000);
    return () => clearInterval(timer);
  }, [thinking]);

  const stepPlayer = (dx, dz) => {
    pPos.current.x = Math.max(-7, Math.min(7, pPos.current.x + dx));
    pPos.current.z = Math.max(-7, Math.min(7, pPos.current.z + dz));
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
    <div style={{ flex: 1, display: "flex", flexDirection: "column", paddingTop: "8px", position: "relative", overflow: "hidden" }}>
      <div style={{ flex: 1, position: "relative", borderRadius: "12px", overflow: "hidden", border: "1px solid #30363d" }}>
        <div ref={mountRef} style={{ width: "100%", height: "100%", cursor: "crosshair" }} />

        {toast && (
          <div style={{ position: "absolute", top: "10px", left: "10px", right: "10px", background: "rgba(13, 17, 23, 0.85)", border: "1px solid #30363d", padding: "8px 12px", borderRadius: "10px", fontSize: "12px", color: "#e6edf3", pointerEvents: "none" }}>
            <strong style={{ color: "#3fb950" }}>🦟 Gnat Bot:</strong> {toast}
          </div>
        )}

        {breakingPct > 0 && (
          <div style={{ position: "absolute", top: "50%", left: "50%", transform: "translate(-50%, -50%)", width: "120px", background: "rgba(0,0,0,0.8)", padding: "6px", borderRadius: "8px", border: "1px solid #f85149", pointerEvents: "none", textAlign: "center" }}>
            <div style={{ fontSize: "11px", color: "#ff7b72", marginBottom: "4px" }}>⛏️ Breaking...</div>
            <div style={{ width: "100%", height: "6px", background: "#30363d", borderRadius: "4px", overflow: "hidden" }}>
              <div style={{ width: breakingPct + "%", height: "100%", background: "#f85149" }} />
            </div>
          </div>
        )}

        <button onClick={() => setChatOpen((o) => !o)} style={{ position: "absolute", bottom: "12px", right: "12px", padding: "10px 14px", borderRadius: "20px", background: "#9333ea", color: "#fff", border: "none", fontWeight: "bold", fontSize: "13px", cursor: "pointer", boxShadow: "0 4px 12px rgba(0,0,0,0.5)" }}>
          {chatOpen ? "✕ Close Chat" : "💬 Chat" + (unread ? " 🔴" : "")}
        </button>

        {chatOpen && (
          <div style={{ position: "absolute", bottom: "58px", right: "12px", left: "12px", height: "230px", background: "rgba(22, 27, 34, 0.95)", border: "1px solid #30363d", borderRadius: "12px", display: "flex", flexDirection: "column", overflow: "hidden", boxShadow: "0 8px 24px rgba(0,0,0,0.7)" }}>
            <div style={{ flex: 1, overflowY: "auto", padding: "8px", display: "flex", flexDirection: "column", gap: "6px", fontSize: "12px" }}>
              {chat.map((m, i) => (
                <div key={i} style={{ alignSelf: m.role === "user" ? "flex-end" : "flex-start", maxWidth: "85%", padding: "6px 10px", borderRadius: "12px", background: m.role === "user" ? "#2f81f7" : "#21262d", color: "#fff" }}>{m.text}</div>
              ))}
              {thinking && <div style={{ color: "#8b949e", fontSize: "11px" }}>🦟 Gnat Bot is flying & scheming...</div>}
              <div ref={endRef} />
            </div>
<form onSubmit={sendMsg} style={{ display: "flex", gap: "6px", padding: "6px", borderTop: "1px solid #30363d", background: "#0d1117" }}>
<input value={input} onChange={(e) => setInput(e.target.value)} placeholder="Talk to Gnat Bot..." style={{ flex: 1, padding: "7px 10px", borderRadius: "16px", border: "1px solid #30363d", background: "#161b22", color: "#fff", fontSize: "12px", outline: "none" }} />
<button type="submit" style={{ padding: "0 12px", borderRadius: "16px", background: "#9333ea", color: "#fff", border: "none", fontWeight: "bold", fontSize: "12px", cursor: "pointer" }}>Send


)}
<div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", paddingTop: "8px", gap: "4px", flexWrap: "wrap" }}>
<div style={{ display: "flex", gap: "4px" }}>
<button onClick={() => { camAngle.current.yaw -= 0.4; }} style={{ padding: "6px 9px", borderRadius: "6px", background: "#21262d", color: "#fff", border: "1px solid #30363d", fontSize: "12px", cursor: "pointer" }}>↺ Cam
<button onClick={() => { camAngle.current.yaw += 0.4; }} style={{ padding: "6px 9px", borderRadius: "6px", background: "#21262d", color: "#fff", border: "1px solid #30363d", fontSize: "12px", cursor: "pointer" }}>↻ Cam
<div style={{ display: "flex", gap: "4px" }}>
<button onClick={() => stepPlayer(0, -1)} style={{ padding: "6px 10px", borderRadius: "6px", background: "#21262d", color: "#fff", border: "1px solid #30363d", fontSize: "12px", cursor: "pointer" }}>↑
<button onClick={() => stepPlayer(-1, 0)} style={{ padding: "6px 10px", borderRadius: "6px", background: "#21262d", color: "#fff", border: "1px solid #30363d", fontSize: "12px", cursor: "pointer" }}>←
<button onClick={() => stepPlayer(0, 1)} style={{ padding: "6px 10px", borderRadius: "6px", background: "#21262d", color: "#fff", border: "1px solid #30363d", fontSize: "12px", cursor: "pointer" }}>↓
<button onClick={() => stepPlayer(1, 0)} style={{ padding: "6px 10px", borderRadius: "6px", background: "#21262d", color: "#fff", border: "1px solid #30363d", fontSize: "12px", cursor: "pointer" }}>→
<div style={{ display: "flex", gap: "6px", alignItems: "center" }}>
<span style={{ fontSize: "11px", color: "#8b949e" }}>Tap: Place • Hold: Break
{["#22c55e", "#3b82f6", "#eab308", "#ef4444"].map((c) => (
<div key={c} onClick={() => setColor(c)} style={{ width: "20px", height: "20px", borderRadius: "4px", background: c, border: color === c ? "2px solid #fff" : "none", cursor: "pointer" }} />
))}



);
}
