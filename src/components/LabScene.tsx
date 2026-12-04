/**
 * Haunted lab 3D scene built with React Three Fiber.
 * Renders the workbench, candle, skull, cauldron, and the SO-101 arm.
 * Applies spooky candlelight, fog, and restrained decorative flicker.
 */

import { useRef, useState, useEffect, useCallback, useMemo } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import URDFLoader from 'urdf-loader';
import type { URDFRobot } from 'urdf-loader';
import { ZERO_POSE, JOINT_NAMES, type JointVector } from '../engine/joints.js';
import type { NormalizedPlan } from '../engine/plan.js';
import { buildTimeline, sampleTimeline, timelineDuration } from '../engine/interpolation.js';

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
    <group position={[0, -0.6, 0]}>
      <mesh receiveShadow position={[0, 0, 0]}>
        <boxGeometry args={[2.4, 0.06, 1.0]} />
        <meshStandardMaterial color="#3a2510" roughness={0.9} metalness={0.05} />
      </mesh>
      {([[-1.0, -0.4, 0.4], [1.0, -0.4, 0.4], [-1.0, -0.4, -0.4], [1.0, -0.4, -0.4]] as [number,number,number][]).map((pos, i) => (
        <mesh key={i} position={pos}>
          <boxGeometry args={[0.07, 0.8, 0.07]} />
          <meshStandardMaterial color="#2a1808" roughness={1.0} />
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
      lightRef.current.intensity = 1.8 * flicker;
    }
  });

  // Candle sits on bench top (y = -0.57 + candle_half_height)
  // Bench top at y=-0.57, candle cylinder height=0.18 so base at bench top => center at -0.57+0.09=-0.48
  return (
    <group position={[-0.75, -0.48, 0.1]}>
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
        intensity={1.8}
        distance={4.0}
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
}

/**
 * Skull rest position is calibrated to the grasp_skull gripper_frame_link
 * world position (x=0.26, z=0.095) with y set to bench-top + skull radius
 * (-0.57 + 0.055 = -0.515). Cauldron-dropped position matches over_cauldron
 * gripper (x=0.011, z=0.299) on the bench surface.
 */
function Skull({ held, inCauldron, gripperWorldPos }: SkullProps) {
  const groupRef = useRef<THREE.Group>(null);
  // Aligned with grasp_skull pose FK: gripper at (0.26, -0.446, 0.095)
  // Skull sits on bench: y = bench_top(-0.57) + skull_radius(0.055) = -0.515
  const restPos: [number, number, number] = [0.26, -0.515, 0.095];
  // Inside cauldron: at over_cauldron x,z with skull settled in cauldron bowl
  const cauldronPos: [number, number, number] = [0.16, -0.465, 0.32];

  useFrame(() => {
    if (!groupRef.current) return;
    if (held) {
      groupRef.current.position.copy(gripperWorldPos);
    } else if (inCauldron) {
      groupRef.current.position.set(...cauldronPos);
    } else {
      groupRef.current.position.set(...restPos);
    }
  });

  return (
    <group ref={groupRef} position={restPos}>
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

  // Positioned at over_cauldron gripper_frame world x=0.16, z=0.32, bench level y=-0.500
  return (
    <group position={[0.16, -0.500, 0.32]}>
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
// Environment: floor, walls, atmospheric props
// ---------------------------------------------------------------------------

function LabEnvironment() {
  return (
    <>
      {/* Stone floor - visible under the workbench */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.9, 0]} receiveShadow>
        <planeGeometry args={[12, 10]} />
        <meshStandardMaterial color="#201c18" roughness={0.95} metalness={0.0} />
      </mesh>
      {/* Back wall */}
      <mesh position={[0, 1.0, -1.5]} receiveShadow>
        <planeGeometry args={[12, 6]} />
        <meshStandardMaterial color="#170e0a" roughness={1.0} />
      </mesh>
      {/* Left wall */}
      <mesh rotation={[0, Math.PI / 2, 0]} position={[-3.5, 1.0, 0]} receiveShadow>
        <planeGeometry args={[6, 6]} />
        <meshStandardMaterial color="#140b08" roughness={1.0} />
      </mesh>
      {/* Cobweb accent */}
      <mesh position={[-2.0, 1.8, -1.1]}>
        <sphereGeometry args={[0.08, 4, 3]} />
        <meshStandardMaterial color="#1a1a1a" roughness={1} transparent opacity={0.4} wireframe />
      </mesh>
    </>
  );
}

// ---------------------------------------------------------------------------
// Ghost glow on the arm (a soft purple point light near the robot)
// ---------------------------------------------------------------------------

interface GhostGlowProps {
  robot: URDFRobot | null;
  possessed: boolean;
  reducedMotion: boolean;
}

function GhostGlow({ robot, possessed, reducedMotion }: GhostGlowProps) {
  const lightRef = useRef<THREE.PointLight>(null);
  const tRef = useRef(0);

  useFrame((_, delta) => {
    if (!lightRef.current) return;
    if (!possessed) {
      lightRef.current.intensity = 0.35;
      return;
    }
    if (reducedMotion) {
      lightRef.current.intensity = 0.9;
      return;
    }
    tRef.current += delta;
    // Gentle undulating pulse when possessed
    lightRef.current.intensity = 0.9 + 0.4 * Math.sin(tRef.current * 2.1) * Math.sin(tRef.current * 3.7);
  });

  // Follow the robot's approximate midpoint
  const pos: [number, number, number] = robot ? [0, -0.1, 0.3] : [0, 0, 0.3];

  return (
    <pointLight
      ref={lightRef}
      position={pos}
      color="#8844cc"
      intensity={0.35}
      distance={1.8}
      decay={2}
    />
  );
}

// ---------------------------------------------------------------------------
// Ghost particle trail while possessed
// ---------------------------------------------------------------------------

const PARTICLE_COUNT = 28;

interface ParticleTrailProps {
  robot: URDFRobot | null;
  gripperPos: THREE.Vector3;
  possessed: boolean;
  reducedMotion: boolean;
}

function ParticleTrail({ gripperPos, possessed, reducedMotion }: ParticleTrailProps) {
  const meshRef = useRef<THREE.Points>(null);

  // Each particle: position (xyz) + age offset
  const particles = useMemo(() => {
    const positions = new Float32Array(PARTICLE_COUNT * 3);
    const offsets = new Float32Array(PARTICLE_COUNT);
    for (let i = 0; i < PARTICLE_COUNT; i++) {
      offsets[i] = (i / PARTICLE_COUNT) * Math.PI * 2;
      positions[i * 3]     = gripperPos.x;
      positions[i * 3 + 1] = gripperPos.y;
      positions[i * 3 + 2] = gripperPos.z;
    }
    return { positions, offsets };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const tRef = useRef(0);
  const historyRef = useRef<THREE.Vector3[]>(
    Array.from({ length: PARTICLE_COUNT }, () => gripperPos.clone()),
  );

  useFrame((_, delta) => {
    if (!meshRef.current || !possessed || reducedMotion) {
      if (meshRef.current) {
        (meshRef.current.material as THREE.PointsMaterial).opacity = 0;
      }
      return;
    }
    tRef.current += delta;

    // Shift history
    historyRef.current.unshift(gripperPos.clone());
    if (historyRef.current.length > PARTICLE_COUNT) historyRef.current.pop();

    const geo = meshRef.current.geometry as THREE.BufferGeometry;
    const pos = geo.attributes['position'] as THREE.BufferAttribute;
    const arr = pos.array as Float32Array;

    for (let i = 0; i < PARTICLE_COUNT; i++) {
      const h = historyRef.current[Math.min(i * 2, historyRef.current.length - 1)];
      const age = i / PARTICLE_COUNT;
      // Slight jitter that drifts upward
      const jx = 0.012 * Math.sin(tRef.current * 4.3 + particles.offsets[i]);
      const jy = 0.018 * age * Math.sin(tRef.current * 2.1 + particles.offsets[i] * 1.3);
      arr[i * 3]     = h.x + jx;
      arr[i * 3 + 1] = h.y + jy;
      arr[i * 3 + 2] = h.z;
    }
    pos.needsUpdate = true;

    const mat = meshRef.current.material as THREE.PointsMaterial;
    mat.opacity = Math.min(1, 0.7 + 0.3 * Math.sin(tRef.current * 3.1));
  });

  return (
    <points ref={meshRef}>
      <bufferGeometry>
        <bufferAttribute
          attach="attributes-position"
          args={[particles.positions, 3]}
        />
      </bufferGeometry>
      <pointsMaterial
        color="#bb66ff"
        size={0.012}
        transparent
        opacity={0}
        depthWrite={false}
        sizeAttenuation
      />
    </points>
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
        // The URDF is in Z-up convention; rotate to Y-up for Three.js
        robot.rotation.x = -Math.PI / 2;
        // Position the robot base on the workbench surface
        robot.position.set(0, -0.57, 0);
        // Scale up so the arm fills more of the viewport
        robot.scale.setScalar(2.2);

        robot.traverse((child) => {
          if ((child as THREE.Mesh).isMesh) {
            const mesh = child as THREE.Mesh;
            const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
            mats.forEach((mat) => {
              if (mat instanceof THREE.MeshStandardMaterial) {
                mat.color.set('#8a7a6a');
                mat.roughness = 0.65;
                mat.metalness = 0.35;
                mat.envMapIntensity = 0.5;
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
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useFrame(() => {
    const robot = robotRef.current;
    if (!robot) return;
    const prev = prevJointsRef.current;
    if (prev && JOINT_NAMES.every((n) => prev[n] === joints[n])) return;
    prevJointsRef.current = { ...joints };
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
      {/* Ambient: enough to make dark surfaces (bench, cauldron) visible */}
      <ambientLight intensity={0.18} color="#2a1a3a" />
      {/* Moonlight from above-back: cool blue-white key light */}
      <directionalLight
        position={[0.5, 3.5, -2.0]}
        intensity={0.65}
        color="#b0c8e8"
        castShadow
      />
      {/* Bench fill from front-above: warms the bench surface and props */}
      <directionalLight
        position={[0.0, 1.0, 2.0]}
        intensity={0.30}
        color="#c09070"
      />
      {/* Rim light from behind-right: separates arm from background */}
      <pointLight position={[1.4, 0.8, -0.8]} intensity={0.6} color="#6633aa" distance={3.5} decay={2} />
      {/* Fill from left: warm purple accent, also lights the candle area */}
      <pointLight position={[-1.8, 0.6, 0.6]} intensity={0.4} color="#4422aa" distance={3.0} decay={2} />
      {/* Under-bench fill: lifts the floor and bench legs out of pure black */}
      <pointLight position={[0.0, -1.0, 0.5]} intensity={0.12} color="#2a1830" distance={2.5} decay={2} />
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
  const [gripperPos, setGripperPos] = useState(() => new THREE.Vector3(0, -0.1, 0.3));
  const [skullHeld, setSkullHeld] = useState(false);
  const [skullInCauldron, setSkullInCauldron] = useState(false);
  const [possessed, setPossessed] = useState(false);

  const rafRef = useRef<number>(0);
  const currentPoseRef = useRef<JointVector>({ ...ZERO_POSE });
  const firedRef = useRef<Set<number>>(new Set());

  const onPropEventRef = useRef(onPropEvent);
  const onPropStateRef = useRef(onPropState);
  useEffect(() => { onPropEventRef.current = onPropEvent; });
  useEffect(() => { onPropStateRef.current = onPropState; });

  const skullHeldRef = useRef(false);
  const skullInCauldronRef = useRef(false);

  /**
   * Skull rest position: on bench at grasp_skull gripper_frame world coords.
   * Cauldron position: bench surface at over_cauldron gripper_frame world coords.
   * Computed via FK: urdf(x,y,z) → world(x*2.2, z*2.2-0.57, -y*2.2).
   */
  const SKULL_REST_POS = useMemo(() => new THREE.Vector3(0.26, -0.515, 0.095), []);
  const CAULDRON_POS   = useMemo(() => new THREE.Vector3(0.16, -0.500, 0.32), []);
  /** Max gripper-to-target distance (world metres) for a prop event to fire. */
  const REACH_THRESHOLD = 0.10;

  const handlePropEvent = useCallback((kind: string, prop: string, atGripperPos: THREE.Vector3) => {
    let accepted = false;
    if (prop === 'skull') {
      if (kind === 'grasp') {
        // Only grasp if gripper is close enough to the skull rest position
        const dist = atGripperPos.distanceTo(SKULL_REST_POS);
        if (!skullHeldRef.current && !skullInCauldronRef.current && dist <= REACH_THRESHOLD) {
          skullHeldRef.current = true;
          setSkullHeld(true);
          setSkullInCauldron(false);
          accepted = true;
        }
      } else if (kind === 'release') {
        if (skullHeldRef.current) {
          // Only drop into cauldron if gripper is close enough; otherwise return to bench
          const dist = atGripperPos.distanceTo(CAULDRON_POS);
          if (dist <= REACH_THRESHOLD) {
            skullHeldRef.current = false;
            skullInCauldronRef.current = true;
            setSkullHeld(false);
            setSkullInCauldron(true);
          } else {
            skullHeldRef.current = false;
            setSkullHeld(false);
          }
          accepted = true;
        }
        // If skull was not held, ignore the release entirely
      }
    }
    if (accepted) {
      onPropEventRef.current?.(kind, prop);
    }
    onPropStateRef.current?.({
      skullHeld: skullHeldRef.current,
      skullInCauldron: skullInCauldronRef.current,
    });
  }, [SKULL_REST_POS, CAULDRON_POS, REACH_THRESHOLD]);

  useEffect(() => {
    if (!plan) return;
    if (!robotInstance) return;
    if (rafRef.current) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = 0;
    }

    const segments = buildTimeline(plan, currentPoseRef.current);
    const duration = timelineDuration(segments);
    if (duration <= 0) return;

    firedRef.current = new Set();
    const startTime = performance.now();
    setPossessed(true);

    const tick = (now: number) => {
      const elapsed = (now - startTime) / 1000;
      const pose = sampleTimeline(segments, elapsed);
      currentPoseRef.current = pose;
      setJoints({ ...pose });

      for (let i = 0; i < segments.length; i++) {
        const seg = segments[i];
        if (!firedRef.current.has(i) && elapsed >= seg.endTime) {
          const ev = plan.steps[seg.stepIndex]?.event;
          if (ev) {
            // Snap to the segment's end pose to get the exact gripper position
            for (const name of JOINT_NAMES) {
              robotInstance.setJointValue(name, seg.end[name]);
            }
            const frame = robotInstance.frames?.['gripper_frame_link'];
            const atPos = new THREE.Vector3();
            if (frame) frame.getWorldPosition(atPos);
            handlePropEvent(ev.kind, ev.prop, atPos);
            // Restore the current interpolated pose
            for (const name of JOINT_NAMES) {
              robotInstance.setJointValue(name, pose[name]);
            }
          }
          firedRef.current.add(i);
        }
      }

      if (elapsed < duration) {
        rafRef.current = requestAnimationFrame(tick);
      } else {
        rafRef.current = 0;
        setPossessed(false);
      }
    };

    rafRef.current = requestAnimationFrame(tick);
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      setPossessed(false);
    };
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
        /*
         * Camera framing for wide displays (up to 4:3 at 2560×1920):
         * - position at [0.1, 0.3, 1.3] gives enough z distance to show the
         *   full arm depth (props sit at z=0.09–0.30) without clipping.
         * - FOV 55 covers the bench width (candle at x=-0.75, arm at x=0.41)
         *   and shows the bench/floor below and arm above in a 4:3 frame.
         * - Near 0.05 avoids z-fighting near the bench top.
         */
        camera={{ position: [0.1, 0.3, 1.3], fov: 55, near: 0.05, far: 30 }}
        gl={{ antialias: true }}
        onCreated={({ scene, camera }) => {
          scene.fog = new THREE.FogExp2('#050305', 0.18);
          scene.background = new THREE.Color('#050305');
          // Tilt camera down toward bench center
          (camera as THREE.PerspectiveCamera).lookAt(0.1, -0.3, 0.0);
        }}
      >
        <SceneLighting />
        <LabEnvironment />
        <Workbench />
        <Candle reducedMotion={reducedMotion} />
        <Skull held={skullHeld} inCauldron={skullInCauldron} gripperWorldPos={gripperPos} />
        <Cauldron bubbling={skullInCauldron} reducedMotion={reducedMotion} />

        <RobotLoader
          onRobot={setRobotInstance}
          onError={setModelError}
          joints={joints}
        />
        <GripperTracker robot={robotInstance} onPosition={setGripperPos} />
        <GhostGlow robot={robotInstance} possessed={possessed} reducedMotion={reducedMotion} />
        {!reducedMotion && (
          <ParticleTrail
            robot={robotInstance}
            gripperPos={gripperPos}
            possessed={possessed}
            reducedMotion={reducedMotion}
          />
        )}
      </Canvas>

      <div className="scene-status" aria-live="polite" aria-atomic="true">
        {!robotInstance && !modelError && 'Loading the haunted lab...'}
      </div>
    </div>
  );
}
