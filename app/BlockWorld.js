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
