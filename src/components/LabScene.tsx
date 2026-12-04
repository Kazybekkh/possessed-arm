/**
 * Haunted lab 3D scene built with React Three Fiber.
 * Renders the workbench, candle, skull, cauldron, and the SO-101 arm.
 * Applies spooky candlelight, fog, and restrained decorative flicker.
 */

import { useRef, useState, useEffect, useCallback } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import URDFLoader from 'urdf-loader';
import type { URDFRobot } from 'urdf-loader';
import { ZERO_POSE, JOINT_NAMES, type JointVector } from '../engine/joints.js';
import type { NormalizedPlan } from '../engine/plan.js';
import { buildTimeline, sampleTimeline, timelineDuration } from '../engine/interpolation.js';
import { BENCH_DEPTH, BENCH_THICKNESS, BENCH_WIDTH, BENCH_Y, FLOOR_Y, skullDropPosition, type SkullPosition } from '../engine/skull.js';

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export interface PropState {
  skullHeld: boolean;
  skullInCauldron: boolean;
}

export interface LabSceneProps {
  plan: NormalizedPlan | null;
  onPropEvent?: (kind: string, prop: string) => void;
  onPropState?: (state: PropState) => void;
  reducedMotion: boolean;
}

// ---------------------------------------------------------------------------
// Workbench
// ---------------------------------------------------------------------------

function Workbench() {
  return (
    <group position={[0, BENCH_Y, 0]}>
      <mesh receiveShadow position={[0, 0, 0]}>
        <boxGeometry args={[BENCH_WIDTH, BENCH_THICKNESS, BENCH_DEPTH]} />
        <meshStandardMaterial color="#2a1a0a" roughness={0.9} metalness={0.05} />
      </mesh>
      {([[-1.0, -0.4, 0.4], [1.0, -0.4, 0.4], [-1.0, -0.4, -0.4], [1.0, -0.4, -0.4]] as [number,number,number][]).map((pos, i) => (
        <mesh key={i} position={pos}>
          <boxGeometry args={[0.07, 0.8, 0.07]} />
          <meshStandardMaterial color="#1e1208" roughness={1.0} />
        </mesh>
      ))}
    </group>
  );
}

// ---------------------------------------------------------------------------
// Candle
// ---------------------------------------------------------------------------

function Candle({ reducedMotion }: { reducedMotion: boolean }) {
  const flameRef = useRef<THREE.Mesh>(null);
  const lightRef = useRef<THREE.PointLight>(null);
  const tRef = useRef(0);

  useFrame((_, delta) => {
    if (reducedMotion) return;
    tRef.current += delta;
    const flicker = 0.85 + 0.15 * Math.sin(tRef.current * 7.3) * Math.sin(tRef.current * 4.1);
    if (flameRef.current) {
      flameRef.current.scale.y = flicker;
      flameRef.current.scale.x = 0.9 + 0.1 * Math.sin(tRef.current * 5.7);
    }
    if (lightRef.current) {
      lightRef.current.intensity = 1.2 * flicker;
    }
  });

  return (
    <group position={[-0.75, -0.54, -0.1]}>
      <mesh>
        <cylinderGeometry args={[0.025, 0.028, 0.18, 8]} />
        <meshStandardMaterial color="#f0e8c8" roughness={0.7} />
      </mesh>
      <mesh position={[0, 0.1, 0]}>
        <cylinderGeometry args={[0.003, 0.003, 0.025, 4]} />
        <meshStandardMaterial color="#2a1a00" />
      </mesh>
      <mesh ref={flameRef} position={[0, 0.12, 0]}>
        <coneGeometry args={[0.016, 0.055, 6]} />
        <meshStandardMaterial
          color="#ff9900"
          emissive="#ff6600"
          emissiveIntensity={2.0}
          transparent
          opacity={0.9}
        />
      </mesh>
      <pointLight
        ref={lightRef}
        color="#ff9933"
        intensity={1.2}
        distance={3.0}
        decay={2}
        castShadow={false}
      />
    </group>
  );
}

// ---------------------------------------------------------------------------
// Skull prop
// ---------------------------------------------------------------------------

interface SkullProps {
  held: boolean;
  inCauldron: boolean;
  gripperWorldPos: THREE.Vector3;
  restPosition: SkullPosition;
}

const SKULL_REST: [number, number, number] = [0.26, -0.515, 0.095];
const SKULL_DROP: [number, number, number] = [0.16, -0.465, 0.32];
const CAULDRON_POSITION: [number, number, number] = [0.16, -0.5, 0.32];
const REACH_THRESHOLD = 0.1;

function Skull({ held, inCauldron, gripperWorldPos, restPosition }: SkullProps) {
  const groupRef = useRef<THREE.Group>(null);

  useFrame(() => {
    if (!groupRef.current) return;
    if (held) {
      groupRef.current.position.copy(gripperWorldPos);
    } else if (inCauldron) {
      groupRef.current.position.set(...SKULL_DROP);
    } else {
      groupRef.current.position.set(...restPosition);
    }
  });

  return (
    <group ref={groupRef} position={restPosition}>
      <mesh position={[0, 0.045, 0]}>
        <sphereGeometry args={[0.055, 10, 8]} />
        <meshStandardMaterial color="#d4c8a0" roughness={0.6} />
      </mesh>
      <mesh position={[0, -0.005, 0.02]}>
        <boxGeometry args={[0.07, 0.03, 0.06]} />
        <meshStandardMaterial color="#c8bc94" roughness={0.65} />
      </mesh>
      <mesh position={[-0.022, 0.048, 0.048]}>
        <sphereGeometry args={[0.018, 6, 5]} />
        <meshStandardMaterial color="#1a0f00" roughness={1} />
      </mesh>
      <mesh position={[0.022, 0.048, 0.048]}>
        <sphereGeometry args={[0.018, 6, 5]} />
        <meshStandardMaterial color="#1a0f00" roughness={1} />
      </mesh>
      <mesh position={[0, 0.025, 0.05]}>
        <boxGeometry args={[0.016, 0.014, 0.01]} />
        <meshStandardMaterial color="#1a0f00" roughness={1} />
      </mesh>
    </group>
  );
}

// ---------------------------------------------------------------------------
// Cauldron
// ---------------------------------------------------------------------------

function Cauldron({ bubbling, reducedMotion }: { bubbling: boolean; reducedMotion: boolean }) {
  const bubbleRef = useRef<THREE.Mesh>(null);
  const tRef = useRef(0);

  useFrame((_, delta) => {
    if (reducedMotion || !bubbling) return;
    tRef.current += delta;
    if (bubbleRef.current) {
      bubbleRef.current.scale.y = 1 + 0.08 * Math.sin(tRef.current * 3.2);
    }
  });

  return (
    <group position={CAULDRON_POSITION}>
      <mesh>
        <cylinderGeometry args={[0.09, 0.07, 0.14, 12]} />
        <meshStandardMaterial color="#1a1a1a" roughness={0.3} metalness={0.6} />
      </mesh>
      <mesh position={[0, 0.075, 0]}>
        <torusGeometry args={[0.09, 0.012, 6, 12]} />
        <meshStandardMaterial color="#2a2a2a" roughness={0.3} metalness={0.7} />
      </mesh>
      <mesh ref={bubbleRef} position={[0, 0.06, 0]}>
        <cylinderGeometry args={[0.082, 0.082, 0.015, 12]} />
        <meshStandardMaterial
          color="#1a4a1a"
          emissive="#003300"
          emissiveIntensity={bubbling ? 0.8 : 0.3}
          roughness={0.1}
          transparent
          opacity={0.9}
        />
      </mesh>
      {([-0.065, 0, 0.065] as number[]).map((x, i) => (
        <mesh key={i} position={[x, -0.095, i === 1 ? 0.065 : 0]}>
          <cylinderGeometry args={[0.008, 0.008, 0.04, 4]} />
          <meshStandardMaterial color="#1a1a1a" roughness={0.3} metalness={0.6} />
        </mesh>
      ))}
    </group>
  );
}

// ---------------------------------------------------------------------------
// Environment
// ---------------------------------------------------------------------------

function LabEnvironment() {
  return (
    <>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, FLOOR_Y, 0]} receiveShadow>
        <planeGeometry args={[8, 8]} />
        <meshStandardMaterial color="#1a1612" roughness={1.0} />
      </mesh>
      <mesh position={[0, 1.0, -1.2]} receiveShadow>
        <planeGeometry args={[8, 5]} />
        <meshStandardMaterial color="#150f0a" roughness={1.0} />
      </mesh>
      <mesh rotation={[0, Math.PI / 2, 0]} position={[-2.5, 1.0, 0]} receiveShadow>
        <planeGeometry args={[4, 5]} />
        <meshStandardMaterial color="#120d08" roughness={1.0} />
      </mesh>
      <mesh position={[-2.0, 1.8, -1.1]}>
        <sphereGeometry args={[0.08, 4, 3]} />
        <meshStandardMaterial color="#1a1a1a" roughness={1} transparent opacity={0.4} wireframe />
      </mesh>
    </>
  );
}

// ---------------------------------------------------------------------------
// Robot loader (runs inside Canvas context)
// ---------------------------------------------------------------------------

interface RobotLoaderProps {
  onRobot: (robot: URDFRobot) => void;
  onError: (err: string) => void;
  joints: JointVector;
}

function RobotLoader({ onRobot, onError, joints }: RobotLoaderProps) {
  const { scene } = useThree();
  const robotRef = useRef<URDFRobot | null>(null);
  const loadedRef = useRef(false);
  const prevJointsRef = useRef<JointVector | null>(null);
  const onRobotRef = useRef(onRobot);
  const onErrorRef = useRef(onError);
  // Update the refs each render so the callbacks are always current
  // without being listed as effect dependencies
  useEffect(() => { onRobotRef.current = onRobot; });
  useEffect(() => { onErrorRef.current = onError; });

  useEffect(() => {
    if (loadedRef.current) return;
    loadedRef.current = true;

    const manager = new THREE.LoadingManager();
    manager.onError = (url) => onErrorRef.current(`Mesh not found: ${url}`);

    const loader = new URDFLoader(manager);
    loader.parseVisual = true;
    loader.parseCollision = false;

    loader.load(
      '/models/so101/so101_new_calib.urdf',
      (robot) => {
        robot.rotation.x = -Math.PI / 2;
        robot.position.set(0, -0.57, 0);
        robot.scale.setScalar(2.2);

        robot.traverse((child) => {
          if ((child as THREE.Mesh).isMesh) {
            const mesh = child as THREE.Mesh;
            const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
            mats.forEach((mat) => {
              if (mat instanceof THREE.MeshStandardMaterial) {
                mat.color.set('#8a7a6a');
                mat.roughness = 0.7;
                mat.metalness = 0.3;
              }
            });
            mesh.castShadow = true;
            mesh.receiveShadow = true;
          }
        });

        robotRef.current = robot;
        scene.add(robot);
        onRobotRef.current(robot);
      },
      undefined,
      (err) => onErrorRef.current(err instanceof Error ? err.message : String(err)),
    );

    return () => {
      if (robotRef.current) scene.remove(robotRef.current);
    };
  // We intentionally only run once on mount
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useFrame(() => {
    const robot = robotRef.current;
    if (!robot) return;
    const prev = prevJointsRef.current;
    if (prev && JOINT_NAMES.every((n) => prev[n] === joints[n])) return;
    prevJointsRef.current = joints;
    for (const name of JOINT_NAMES) {
      robot.setJointValue(name, joints[name]);
    }
  });

  return null;
}

// ---------------------------------------------------------------------------
// Gripper world position tracker
// ---------------------------------------------------------------------------

interface GripperTrackerProps {
  robot: URDFRobot | null;
  onPosition: (pos: THREE.Vector3) => void;
}

function GripperTracker({ robot, onPosition }: GripperTrackerProps) {
  const onPositionRef = useRef(onPosition);
  useEffect(() => { onPositionRef.current = onPosition; });

  useFrame(() => {
    if (!robot) return;
    const frame = robot.frames?.['gripper_frame_link'];
    if (!frame) return;
    const pos = new THREE.Vector3();
    frame.getWorldPosition(pos);
    onPositionRef.current(pos);
  });
  return null;
}

// ---------------------------------------------------------------------------
// Scene lighting
// ---------------------------------------------------------------------------

function SceneLighting() {
  return (
    <>
      <ambientLight intensity={0.04} color="#1a1030" />
      <directionalLight position={[0, 3, 1]} intensity={0.12} color="#2a2060" />
      <pointLight position={[2, 1, 0.5]} intensity={0.3} color="#4a1060" distance={4} decay={2} />
    </>
  );
}

// ---------------------------------------------------------------------------
// Main LabScene
// ---------------------------------------------------------------------------

export function LabScene({ plan, onPropEvent, onPropState, reducedMotion }: LabSceneProps) {
  const [robotInstance, setRobotInstance] = useState<URDFRobot | null>(null);
  const [modelError, setModelError] = useState<string | null>(null);
  const [joints, setJoints] = useState<JointVector>({ ...ZERO_POSE });
  const [gripperPos, setGripperPos] = useState(() => new THREE.Vector3());
  const [skullHeld, setSkullHeld] = useState(false);
  const [skullInCauldron, setSkullInCauldron] = useState(false);
  const [skullRestPosition, setSkullRestPosition] = useState<SkullPosition>(SKULL_REST);

  const rafRef = useRef<number>(0);
  const currentPoseRef = useRef<JointVector>({ ...ZERO_POSE });
  const firedRef = useRef<Set<number>>(new Set());

  // Keep callbacks stable via refs
  const onPropEventRef = useRef(onPropEvent);
  const onPropStateRef = useRef(onPropState);
  useEffect(() => { onPropEventRef.current = onPropEvent; });
  useEffect(() => { onPropStateRef.current = onPropState; });

  // Ref to current prop state so the callback can read it without stale closure
  const skullHeldRef = useRef(false);
  const skullInCauldronRef = useRef(false);
  const skullRestPositionRef = useRef<SkullPosition>(SKULL_REST);

  const handlePropEvent = useCallback((kind: string, prop: string, gripper: THREE.Vector3) => {
    if (prop === 'skull') {
      if (kind === 'grasp') {
        // Only attach if the skull is available (not already held or in cauldron)
        if (!skullHeldRef.current && !skullInCauldronRef.current &&
            gripper.distanceTo(new THREE.Vector3(...skullRestPositionRef.current)) <= REACH_THRESHOLD) {
          skullHeldRef.current = true;
          setSkullHeld(true);
          setSkullInCauldron(false);
        }
      } else if (kind === 'release') {
        if (!skullHeldRef.current) return;
        const inCauldron = gripper.distanceTo(new THREE.Vector3(...CAULDRON_POSITION)) <= REACH_THRESHOLD;
        if (!inCauldron) {
          const position = skullDropPosition(gripper.x, gripper.z);
          skullRestPositionRef.current = position;
          setSkullRestPosition(position);
        }
        skullHeldRef.current = false;
        skullInCauldronRef.current = inCauldron;
        setSkullHeld(false);
        setSkullInCauldron(inCauldron);
      }
    }
    onPropEventRef.current?.(kind, prop);
    onPropStateRef.current?.({
      skullHeld: skullHeldRef.current,
      skullInCauldron: skullInCauldronRef.current,
    });
  }, []);

  useEffect(() => {
    if (!plan || !robotInstance) return;
    if (rafRef.current) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = 0;
    }

    const segments = buildTimeline(plan, currentPoseRef.current);
    const duration = timelineDuration(segments);
    if (duration <= 0) return;

    firedRef.current = new Set();
    const startTime = performance.now();

    const tick = (now: number) => {
      const elapsed = (now - startTime) / 1000;
      const pose = sampleTimeline(segments, elapsed);
      currentPoseRef.current = pose;
      setJoints({ ...pose });

      for (let i = 0; i < segments.length; i++) {
        const seg = segments[i];
        if (!firedRef.current.has(i) && elapsed >= seg.endTime) {
          const ev = plan.steps[seg.stepIndex]?.event;
          const frame = robotInstance.frames?.['gripper_frame_link'];
          if (ev && frame) {
            for (const name of JOINT_NAMES) robotInstance.setJointValue(name, seg.end[name]);
            handlePropEvent(ev.kind, ev.prop, frame.getWorldPosition(new THREE.Vector3()));
            for (const name of JOINT_NAMES) robotInstance.setJointValue(name, pose[name]);
          }
          firedRef.current.add(i);
        }
      }

      if (elapsed < duration) {
        rafRef.current = requestAnimationFrame(tick);
      } else {
        rafRef.current = 0;
      }
    };

    rafRef.current = requestAnimationFrame(tick);
    return () => { if (rafRef.current) cancelAnimationFrame(rafRef.current); };
  }, [plan, robotInstance, handlePropEvent]);

  if (modelError) {
    return (
      <div className="scene-error" role="alert">
        <p>The lab is too dark to see</p>
        <p className="scene-error-detail">{modelError}</p>
      </div>
    );
  }

  return (
    <div className="lab-canvas-wrap" aria-label="Haunted lab 3D scene">
      <Canvas
        shadows
        camera={{ position: [0, 0.4, 1.8], fov: 48 }}
        gl={{ antialias: true }}
        onCreated={({ scene }) => {
          scene.fog = new THREE.FogExp2('#050305', 0.28);
          scene.background = new THREE.Color('#050305');
        }}
      >
        <SceneLighting />
        <LabEnvironment />
        <Workbench />
        <Candle reducedMotion={reducedMotion} />
        <Skull held={skullHeld} inCauldron={skullInCauldron} gripperWorldPos={gripperPos} restPosition={skullRestPosition} />
        <Cauldron bubbling={skullInCauldron} reducedMotion={reducedMotion} />

        <RobotLoader
          onRobot={setRobotInstance}
          onError={setModelError}
          joints={joints}
        />
        <GripperTracker robot={robotInstance} onPosition={setGripperPos} />
      </Canvas>

      <div className="scene-status" aria-live="polite" aria-atomic="true">
        {!robotInstance && !modelError && 'Loading the haunted lab...'}
      </div>
    </div>
  );
}
