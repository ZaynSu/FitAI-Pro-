"use client";

import { Canvas } from "@react-three/fiber";
import { OrbitControls, Html } from "@react-three/drei";
import { useMemo, useState } from "react";
import * as THREE from "three";
import { fatigueColor, type Muscle } from "@/lib/intensity";

type FatigueMap = Partial<Record<Muscle, number>>;

interface MusclePartProps {
  name: Muscle;
  position: [number, number, number];
  geometry: "box" | "sphere" | "cylinder";
  args: number[];
  rotation?: [number, number, number];
  fatigue: number;
  onHover: (name: Muscle | null, level: number) => void;
}

function MusclePart({ name, position, geometry, args, rotation, fatigue, onHover }: MusclePartProps) {
  const [hovered, setHovered] = useState(false);
  const color = useMemo(() => fatigueColor(fatigue), [fatigue]);

  // 未训练肌群用暗灰；训练过的用疲劳颜色
  const fillColor = fatigue > 0 ? color : "#3a4255";
  const emissive = fatigue > 0 ? new THREE.Color(color).multiplyScalar(0.25) : new THREE.Color("#000000");

  const geom =
    geometry === "box"
      ? <boxGeometry args={args as any} />
      : geometry === "sphere"
      ? <sphereGeometry args={args as any} />
      : <cylinderGeometry args={args as any} />;

  return (
    <mesh
      position={position}
      rotation={rotation}
      onPointerOver={(e) => {
        e.stopPropagation();
        setHovered(true);
        onHover(name, fatigue);
      }}
      onPointerOut={(e) => {
        e.stopPropagation();
        setHovered(false);
        onHover(null, 0);
      }}
      scale={hovered ? 1.05 : 1}
    >
      {geom}
      <meshStandardMaterial
        color={fillColor}
        emissive={emissive}
        roughness={0.55}
        metalness={0.15}
      />
    </mesh>
  );
}

function HumanBody({ fatigue, setHover }: { fatigue: FatigueMap; setHover: (n: Muscle | null, l: number) => void }) {
  const f = (m: Muscle) => fatigue[m] ?? 0;

  return (
    <group position={[0, -1.4, 0]}>
      {/* 头 + 脖子 */}
      <mesh position={[0, 3.4, 0]}>
        <sphereGeometry args={[0.32, 24, 24]} />
        <meshStandardMaterial color="#475066" roughness={0.6} />
      </mesh>
      <mesh position={[0, 3.0, 0]}>
        <cylinderGeometry args={[0.12, 0.15, 0.25, 16]} />
        <meshStandardMaterial color="#3a4255" />
      </mesh>

      {/* 胸 (前) */}
      <MusclePart name="胸" position={[0, 2.55, 0.16]} geometry="box" args={[0.95, 0.5, 0.18]} fatigue={f("胸")} onHover={setHover} />

      {/* 背 (后) */}
      <MusclePart name="背" position={[0, 2.3, -0.18]} geometry="box" args={[0.95, 0.95, 0.18]} fatigue={f("背")} onHover={setHover} />

      {/* 腹 */}
      <MusclePart name="腹" position={[0, 1.85, 0.16]} geometry="box" args={[0.55, 0.6, 0.16]} fatigue={f("腹")} onHover={setHover} />

      {/* 下背 */}
      <MusclePart name="下背" position={[0, 1.85, -0.16]} geometry="box" args={[0.55, 0.55, 0.14]} fatigue={f("下背")} onHover={setHover} />

      {/* 肩 (左右) */}
      <MusclePart name="肩" position={[-0.6, 2.7, 0]} geometry="sphere" args={[0.22, 16, 16]} fatigue={f("肩")} onHover={setHover} />
      <MusclePart name="肩" position={[0.6, 2.7, 0]} geometry="sphere" args={[0.22, 16, 16]} fatigue={f("肩")} onHover={setHover} />

      {/* 二头 */}
      <MusclePart name="二头" position={[-0.7, 2.25, 0.06]} geometry="cylinder" args={[0.13, 0.13, 0.45, 14]} fatigue={f("二头")} onHover={setHover} />
      <MusclePart name="二头" position={[0.7, 2.25, 0.06]} geometry="cylinder" args={[0.13, 0.13, 0.45, 14]} fatigue={f("二头")} onHover={setHover} />

      {/* 三头 (在臂后侧) */}
      <MusclePart name="三头" position={[-0.7, 2.25, -0.08]} geometry="cylinder" args={[0.12, 0.12, 0.45, 14]} fatigue={f("三头")} onHover={setHover} />
      <MusclePart name="三头" position={[0.7, 2.25, -0.08]} geometry="cylinder" args={[0.12, 0.12, 0.45, 14]} fatigue={f("三头")} onHover={setHover} />

      {/* 前臂 */}
      <MusclePart name="前臂" position={[-0.7, 1.75, 0]} geometry="cylinder" args={[0.1, 0.11, 0.45, 14]} fatigue={f("前臂")} onHover={setHover} />
      <MusclePart name="前臂" position={[0.7, 1.75, 0]} geometry="cylinder" args={[0.1, 0.11, 0.45, 14]} fatigue={f("前臂")} onHover={setHover} />

      {/* 臀 */}
      <MusclePart name="臀" position={[0, 1.4, -0.1]} geometry="box" args={[0.65, 0.4, 0.28]} fatigue={f("臀")} onHover={setHover} />

      {/* 股四 (前) */}
      <MusclePart name="股四" position={[-0.22, 0.85, 0.05]} geometry="cylinder" args={[0.17, 0.17, 0.7, 14]} fatigue={f("股四")} onHover={setHover} />
      <MusclePart name="股四" position={[0.22, 0.85, 0.05]} geometry="cylinder" args={[0.17, 0.17, 0.7, 14]} fatigue={f("股四")} onHover={setHover} />

      {/* 腘绳 (后) */}
      <MusclePart name="腘绳" position={[-0.22, 0.85, -0.13]} geometry="cylinder" args={[0.15, 0.15, 0.7, 14]} fatigue={f("腘绳")} onHover={setHover} />
      <MusclePart name="腘绳" position={[0.22, 0.85, -0.13]} geometry="cylinder" args={[0.15, 0.15, 0.7, 14]} fatigue={f("腘绳")} onHover={setHover} />

      {/* 小腿 */}
      <MusclePart name="小腿" position={[-0.22, 0.2, 0]} geometry="cylinder" args={[0.13, 0.15, 0.55, 14]} fatigue={f("小腿")} onHover={setHover} />
      <MusclePart name="小腿" position={[0.22, 0.2, 0]} geometry="cylinder" args={[0.13, 0.15, 0.55, 14]} fatigue={f("小腿")} onHover={setHover} />

      {/* 脚 */}
      <mesh position={[-0.22, -0.15, 0.1]}>
        <boxGeometry args={[0.2, 0.1, 0.32]} />
        <meshStandardMaterial color="#3a4255" />
      </mesh>
      <mesh position={[0.22, -0.15, 0.1]}>
        <boxGeometry args={[0.2, 0.1, 0.32]} />
        <meshStandardMaterial color="#3a4255" />
      </mesh>
    </group>
  );
}

export function Anatomy3D({ fatigue }: { fatigue: FatigueMap }) {
  const [hover, setHover] = useState<{ name: Muscle | null; level: number }>({ name: null, level: 0 });

  return (
    <div className="relative w-full" style={{ height: 540 }}>
      <Canvas camera={{ position: [0, 1.2, 4.6], fov: 45 }} shadows>
        <ambientLight intensity={0.45} />
        <directionalLight position={[3, 5, 4]} intensity={1.0} />
        <directionalLight position={[-3, 2, -4]} intensity={0.3} color="#7b61ff" />
        <HumanBody fatigue={fatigue} setHover={(n, l) => setHover({ name: n, level: l })} />
        <OrbitControls enablePan={false} minDistance={2.5} maxDistance={8} />
      </Canvas>

      {hover.name && (
        <div className="absolute top-3 left-3 px-3 py-2 rounded-lg bg-ink-900/85 border border-cyan-brand/50">
          <div className="text-cyan-brand font-display text-lg">{hover.name}</div>
          <div className="text-xs text-slate-300">疲劳度 {hover.level.toFixed(1)} / 10</div>
        </div>
      )}

      <div className="absolute bottom-3 right-3 px-3 py-2 rounded-lg bg-ink-900/85 border border-ink-600 text-xs">
        <div className="text-slate-400 mb-1">疲劳色阶</div>
        <div className="w-44 h-2 rounded"
          style={{
            background: "linear-gradient(90deg, hsl(200 80% 50%), hsl(120 80% 50%), hsl(60 80% 50%), hsl(0 80% 50%))",
          }} />
        <div className="flex justify-between text-[10px] text-slate-500 mt-1">
          <span>0 轻</span><span>5 中</span><span>10 过载</span>
        </div>
      </div>
    </div>
  );
}
