import React, { useRef, useState, useEffect, useCallback, Suspense, useMemo, memo } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { OrbitControls, Html, useGLTF, Center, ContactShadows, Environment } from '@react-three/drei';
import * as THREE from 'three';
import ErrorBoundary from '../ErrorBoundary';

// Detailed Hotspot definitions per vehicle type (precisely aligned with real vehicle scales)
export const VEHICLE_CONFIGS = {
    '2-Wheeler': {
        label: 'Real Street Motorcycle',
        icon: '🏍️',
        camera: [2.8, 1.4, 2.6],
        modelPath: '/models/motorcycle.glb',
        hotspots: {
            front: { position: [0, 0.45, 1.05], cameraPos: [0.9, 1.05, 3.1], cameraTarget: [0, 0.48, 0.55], label: 'Front Wheel & Disc Brake' },
            handlebar: { position: [0, 1.15, 0.52], cameraPos: [1.4, 1.65, 2.3], cameraTarget: [0, 0.95, 0.35], label: 'Handlebars & Headlight' },
            tank: { position: [0, 0.92, 0.1], cameraPos: [2.4, 1.45, 1.3], cameraTarget: [0, 0.78, 0.05], label: 'Fuel Tank & Frame' },
            seat: { position: [0, 0.82, -0.35], cameraPos: [-2.4, 1.45, -1.4], cameraTarget: [0, 0.72, -0.2], label: 'Rider Seat & Chassis' },
            left: { position: [-0.48, 0.52, 0.05], cameraPos: [-2.9, 1.1, 0.4], cameraTarget: [-0.15, 0.52, 0.05], label: 'Left Engine & Guard' },
            right: { position: [0.48, 0.38, -0.4], cameraPos: [2.9, 1.05, -0.6], cameraTarget: [0.15, 0.45, -0.25], label: 'Exhaust Silencer & Pipe' },
            rear: { position: [0, 0.52, -1.05], cameraPos: [0.9, 1.15, -3.1], cameraTarget: [0, 0.52, -0.55], label: 'Rear Wheel & Suspension' }
        }
    },
    '4-Wheeler': {
        label: 'Real Production Car',
        icon: '🚗',
        camera: [3.4, 1.8, 3.4],
        modelPath: '/models/car.glb',
        hotspots: {
            front: { position: [0, 0.62, 1.95], cameraPos: [0.4, 1.35, 4.1], cameraTarget: [0, 0.55, 0.8], label: 'Front Bumper & Headlights' },
            rear: { position: [0, 0.74, -1.95], cameraPos: [-0.4, 1.45, -4.1], cameraTarget: [0, 0.6, -0.8], label: 'Rear Bumper & Tailgate' },
            left: { position: [-1.02, 0.75, 0.05], cameraPos: [-4.0, 1.45, 0.5], cameraTarget: [-0.35, 0.65, 0.05], label: 'Driver Door & Mirror' },
            right: { position: [1.02, 0.75, 0.05], cameraPos: [4.0, 1.45, 0.5], cameraTarget: [0.35, 0.65, 0.05], label: 'Passenger Door & Mirror' },
            roof: { position: [0, 1.32, -0.15], cameraPos: [0.3, 4.4, 1.6], cameraTarget: [0, 0.9, -0.1], label: 'Roof Panel & Windshield' },
            wheels: { position: [-0.96, 0.34, 1.25], cameraPos: [-3.1, 0.95, 2.3], cameraTarget: [-0.55, 0.42, 0.9], label: 'Alloy Wheel & Caliper' }
        }
    },
    'Commercial': {
        label: 'Real Commercial Transport',
        icon: '🚌',
        camera: [4.6, 2.6, 4.8],
        modelPath: '/models/commercial.glb',
        hotspots: {
            front: { position: [0, 0.78, 2.3], cameraPos: [0.5, 1.65, 5.1], cameraTarget: [0, 0.8, 1.0], label: 'Front Cab & Bumper' },
            cab: { position: [0, 1.85, 1.5], cameraPos: [2.6, 2.4, 4.2], cameraTarget: [0, 1.4, 1.1], label: 'Driver Cabin & Windshield' },
            left: { position: [-1.15, 1.05, 0.2], cameraPos: [-5.1, 1.75, 0.6], cameraTarget: [-0.35, 0.9, 0.1], label: 'Driver Side Body' },
            right: { position: [1.15, 1.05, 0.2], cameraPos: [5.1, 1.75, 0.6], cameraTarget: [0.35, 0.9, 0.1], label: 'Passenger Side Body' },
            cargo: { position: [0, 1.65, -0.8], cameraPos: [-3.4, 3.6, -2.5], cameraTarget: [0, 1.2, -0.5], label: 'Commercial Cargo Tank/Deck' },
            rear: { position: [0, 1.05, -2.35], cameraPos: [-0.5, 1.75, -5.1], cameraTarget: [0, 0.9, -1.0], label: 'Rear Cargo Doors & Lights' },
            wheels: { position: [-1.12, 0.45, -1.15], cameraPos: [-3.8, 1.1, -2.2], cameraTarget: [-0.6, 0.5, -0.9], label: 'Commercial Axle Wheels' }
        }
    }
};

/* Preload real GLB models for instant zero-latency rendering */
try {
    useGLTF.preload('/models/motorcycle.glb');
    useGLTF.preload('/models/car.glb');
    useGLTF.preload('/models/commercial.glb');
} catch (e) {
    // Preload graceful fallback
}

/* =========================================================================
   REAL-LIFE VEHICLE 1: Photorealistic Motorcycle GLB Model (Memoized to prevent memory leak)
   ========================================================================= */
const MotorcycleRealModel = () => {
    const { scene } = useGLTF('/models/motorcycle.glb');
    const model = useMemo(() => scene.clone(), [scene]);
    return (
        <Center top>
            <primitive object={model} scale={1.85} rotation={[0, 0, 0]} />
        </Center>
    );
};

/* =========================================================================
   REAL-LIFE VEHICLE 2: Photorealistic Production Car GLB Model (Memoized)
   ========================================================================= */
const CarRealModel = () => {
    const { scene } = useGLTF('/models/car.glb');
    const model = useMemo(() => scene.clone(), [scene]);
    return (
        <Center top>
            <primitive object={model} scale={0.92} rotation={[0, Math.PI, 0]} />
        </Center>
    );
};

/* =========================================================================
   REAL-LIFE VEHICLE 3: Photorealistic Commercial Transport GLB Model (Memoized)
   ========================================================================= */
const CommercialRealModel = () => {
    const { scene } = useGLTF('/models/commercial.glb');
    const model = useMemo(() => scene.clone(), [scene]);
    return (
        <Center top>
            <primitive object={model} scale={0.88} rotation={[0, 0, 0]} />
        </Center>
    );
};

/* 3D Loading Fallback indicator while GLB parses */
const LoadingSpinner3D = ({ label }) => (
    <Html center>
        <div className="d-flex flex-column align-items-center bg-dark bg-opacity-75 p-3 rounded-3 text-white border border-secondary shadow">
            <div className="spinner-border spinner-border-sm text-primary mb-2" role="status"></div>
            <span className="small fw-semibold">{label || 'Loading 3D Model...'}</span>
        </div>
    </Html>
);

/* =========================================================================
   CLEAN NON-OVERLAPPING 3D HOTSPOT PIN MARKER (Memoized for high performance)
   ========================================================================= */
const HotspotMarker = memo(({ 
    index, 
    zoneKey, 
    loc, 
    data, 
    isSelected, 
    isHovered, 
    onHover, 
    onClick 
}) => {
    if (!loc) return null;

    const hasPhoto = Boolean(data?.photoUrl);
    const severity = data?.severity || 'Moderate';
    const isActive = isSelected || isHovered;

    let pinColor = '#475569';
    if (hasPhoto) {
        if (severity === 'Severe') pinColor = '#dc2626';
        else if (severity === 'Moderate') pinColor = '#f59e0b';
        else pinColor = '#10b981';
    } else if (isSelected) {
        pinColor = '#b87554';
    }

    return (
        <group position={loc.position}>
            {/* Small 3D Surface Sphere Indicator */}
            <mesh 
                onClick={(e) => { e.stopPropagation(); onClick(zoneKey, data); }}
                onPointerOver={(e) => { e.stopPropagation(); onHover(zoneKey); }}
                onPointerOut={(e) => { e.stopPropagation(); onHover(null); }}
            >
                <sphereGeometry args={[0.07, 16, 16]} />
                <meshStandardMaterial 
                    color={pinColor} 
                    emissive={pinColor} 
                    emissiveIntensity={isActive ? 2.0 : 0.8} 
                />
            </mesh>

            {/* Glowing Ground / Surface Halo Ring */}
            <mesh rotation={[-Math.PI / 2, 0, 0]}>
                <ringGeometry args={[0.09, 0.15, 24]} />
                <meshBasicMaterial color={pinColor} opacity={isActive ? 0.9 : 0.4} transparent />
            </mesh>

            {/* Non-Overlapping Compact Pin Badge */}
            <Html center position={[0, 0.22, 0]} style={{ pointerEvents: 'auto' }}>
                <div 
                    className="position-relative d-flex flex-column align-items-center"
                    onMouseEnter={() => onHover(zoneKey)}
                    onMouseLeave={() => onHover(null)}
                >
                    <button
                        type="button"
                        onClick={(e) => { e.stopPropagation(); onClick(zoneKey, data); }}
                        className={`btn p-0 rounded-circle shadow d-flex align-items-center justify-content-center text-white fw-bold ${
                            isSelected 
                                ? 'bg-primary border border-2 border-white' 
                                : hasPhoto 
                                    ? 'bg-danger border border-white' 
                                    : 'bg-dark bg-opacity-85 border border-secondary'
                        }`}
                        style={{
                            width: '26px',
                            height: '26px',
                            fontSize: '0.72rem',
                            cursor: 'pointer',
                            transform: isActive ? 'scale(1.25)' : 'scale(1.0)',
                            transition: 'transform 0.15s ease-out, box-shadow 0.15s ease-out',
                            boxShadow: isActive ? '0 0 12px rgba(204, 153, 127, 0.8)' : undefined
                        }}
                        title={data?.label || loc.label}
                    >
                        {hasPhoto ? '📷' : (index + 1)}
                    </button>

                    {/* Single-Target Floating Tooltip (Appears ONLY on hover or when selected) */}
                    {isActive && (
                        <div
                            className="position-absolute bottom-100 start-50 translate-middle-x mb-2 px-2 py-1 rounded shadow-lg text-nowrap"
                            style={{
                                backgroundColor: 'rgba(36, 32, 30, 0.95)',
                                color: '#ffffff',
                                fontSize: '0.74rem',
                                border: isSelected ? '1px solid #cc997f' : '1px solid rgba(221, 190, 169, 0.35)',
                                zIndex: 10000,
                                pointerEvents: 'none'
                            }}
                        >
                            <div className="fw-bold d-flex align-items-center gap-1">
                                <span>{hasPhoto ? '📷' : '📍'}</span>
                                <span>#{index + 1} {data?.label || loc.label}</span>
                            </div>
                            {hasPhoto && (
                                <div className="text-warning small" style={{ fontSize: '0.68rem' }}>
                                    ● Photo Linked ({severity})
                                </div>
                            )}
                        </div>
                    )}
                </div>
            </Html>
        </group>
    );
});

/* =========================================================================
   SMOOTH SPHERICAL CAMERA RIG (Orbits cleanly around vehicle to any clicked pin)
   ========================================================================= */
const CameraRig = ({ controlsRef, cameraGoal, isAnimatingRef }) => {
    const desiredPos = useMemo(() => new THREE.Vector3(), []);
    const desiredTarget = useMemo(() => new THREE.Vector3(), []);
    const currentOffset = useMemo(() => new THREE.Vector3(), []);
    const goalOffset = useMemo(() => new THREE.Vector3(), []);

    useEffect(() => {
        if (!cameraGoal) return;
        desiredPos.set(...cameraGoal.position);
        desiredTarget.set(...(cameraGoal.target || [0, 0.5, 0]));
        isAnimatingRef.current = true;
    }, [cameraGoal, desiredPos, desiredTarget, isAnimatingRef]);

    useFrame((_, delta) => {
        if (!isAnimatingRef.current || !controlsRef.current) return;

        const controls = controlsRef.current;
        const step = 1 - Math.exp(-7 * Math.min(delta, 0.1));

        // Smoothly interpolate look-at target
        controls.target.lerp(desiredTarget, step);

        // Interpolate camera orbit direction + radius spherically so camera never clips through the vehicle
        currentOffset.copy(controls.object.position).sub(controls.target);
        goalOffset.copy(desiredPos).sub(desiredTarget);

        const currentRadius = currentOffset.length() || 0.001;
        const goalRadius = goalOffset.length() || 0.001;
        const nextRadius = THREE.MathUtils.lerp(currentRadius, goalRadius, step);

        currentOffset.normalize();
        goalOffset.normalize();

        // Handle 180-degree opposite transitions (e.g. Front <-> Rear) by orbiting around the side
        if (currentOffset.dot(goalOffset) < -0.95) {
            currentOffset.x += 0.35;
            currentOffset.normalize();
        }

        currentOffset.lerp(goalOffset, step).normalize().multiplyScalar(nextRadius);
        controls.object.position.copy(controls.target).add(currentOffset);
        controls.update();

        const posDist = controls.object.position.distanceTo(desiredPos);
        const tgtDist = controls.target.distanceTo(desiredTarget);

        if (posDist < 0.03 && tgtDist < 0.03) {
            controls.object.position.copy(desiredPos);
            controls.target.copy(desiredTarget);
            controls.update();
            isAnimatingRef.current = false;
        }
    });

    return null;
};

/* =========================================================================
   Main Vehicle Inspection Canvas Component
   ========================================================================= */
const VehicleInspectionCanvas = ({ 
    vehicleType = '4-Wheeler', 
    damageHotspots = [], 
    onSelectHotspot, 
    selectedZone = null,
    allowMapping = false 
}) => {
    const [activeType, setActiveType] = useState(vehicleType);
    const [internalSelectedZone, setInternalSelectedZone] = useState(selectedZone);
    const [hoveredZone, setHoveredZone] = useState(null);
    const [canvasKey, setCanvasKey] = useState(0);
    const [webglLost, setWebglLost] = useState(false);
    const [cameraGoal, setCameraGoal] = useState(null);
    const controlsRef = useRef(null);
    const isAnimatingRef = useRef(false);

    useEffect(() => {
        if (vehicleType && VEHICLE_CONFIGS[vehicleType]) {
            setActiveType(vehicleType);
        }
    }, [vehicleType]);

    const activeConfig = VEHICLE_CONFIGS[activeType] || VEHICLE_CONFIGS['4-Wheeler'];

    const hotspotsByZone = useMemo(() => {
        const map = {};
        damageHotspots.forEach(spot => {
            map[spot.zone] = spot;
        });
        return map;
    }, [damageHotspots]);

    const setCameraView = useCallback((x, y, z, target = [0, 0.5, 0]) => {
        setCameraGoal({
            position: [x, y, z],
            target,
            id: Date.now() + Math.random()
        });
    }, []);

    const focusHotspotCamera = useCallback((zoneKey, typeKey = activeType) => {
        const config = VEHICLE_CONFIGS[typeKey] || VEHICLE_CONFIGS['4-Wheeler'];
        const hotspot = config?.hotspots?.[zoneKey];
        if (!hotspot) return;

        if (hotspot.cameraPos) {
            setCameraView(
                hotspot.cameraPos[0],
                hotspot.cameraPos[1],
                hotspot.cameraPos[2],
                hotspot.cameraTarget || [0, 0.55, 0]
            );
            return;
        }

        // Fallback: orient camera outward from vehicle center toward the pin's coordinates
        const [px, py, pz] = hotspot.position;
        const dist = Math.hypot(px, pz) || 1;
        setCameraView((px / dist) * 3.8, Math.max(py + 0.8, 1.2), (pz / dist) * 3.8, [px * 0.3, py * 0.8, pz * 0.3]);
    }, [activeType, setCameraView]);

    // Sync external selectedZone changes (e.g., selecting a row in the Damage Table)
    useEffect(() => {
        setInternalSelectedZone(selectedZone);
        if (selectedZone && activeConfig.hotspots[selectedZone]) {
            focusHotspotCamera(selectedZone, activeType);
        }
    }, [selectedZone, activeType, activeConfig, focusHotspotCamera]);

    const handleSwitchType = (vKey) => {
        setActiveType(vKey);
        setHoveredZone(null);
        const nextConf = VEHICLE_CONFIGS[vKey];
        if (nextConf) {
            setCameraView(nextConf.camera[0], nextConf.camera[1], nextConf.camera[2], [0, 0.5, 0]);
        }
    };

    const handleHotspotSelect = (zoneKey, spotData) => {
        const loc = activeConfig.hotspots[zoneKey];
        setInternalSelectedZone(zoneKey);
        focusHotspotCamera(zoneKey, activeType);
        if (onSelectHotspot) {
            onSelectHotspot(zoneKey, spotData || { zone: zoneKey, label: loc?.label || zoneKey });
        }
    };

    const handleRestartEngine = () => {
        setWebglLost(false);
        setCanvasKey(prev => prev + 1);
    };

    const currentSelectedZone = selectedZone !== null ? selectedZone : internalSelectedZone;

    // Current focused zone info for HUD
    const activeZoneKey = hoveredZone || currentSelectedZone;
    const activeZoneLoc = activeZoneKey ? activeConfig.hotspots[activeZoneKey] : null;
    const activeZoneData = activeZoneKey ? hotspotsByZone[activeZoneKey] : null;

    return (
        <div className="card shadow-sm border-0 mb-4 overflow-hidden">
            {/* Header Toolbar */}
            <div 
                className="card-header bg-dark text-white d-flex flex-wrap justify-content-between align-items-center py-2"
                style={{
                    background: 'linear-gradient(135deg, #201c1a 0%, #2b2523 100%)',
                    backgroundColor: '#201c1a',
                    borderBottom: '1px solid rgba(204, 153, 127, 0.25)',
                    color: '#ffffff'
                }}
            >
                <div className="d-flex align-items-center gap-2">
                    <span style={{ fontSize: '1.2rem' }}>{activeConfig.icon}</span>
                    <h6 className="mb-0 fw-bold text-white">3D {activeConfig.label} Inspection</h6>
                </div>

                {/* Model Type Selector */}
                <div className="d-flex align-items-center gap-2 mt-1 mt-md-0">
                    <div className="btn-group btn-group-sm" role="group" aria-label="Vehicle Type Switcher">
                        {Object.entries(VEHICLE_CONFIGS).map(([vKey, conf]) => {
                            const isSelected = activeType === vKey;
                            return (
                                <button
                                    key={vKey}
                                    type="button"
                                    onClick={() => handleSwitchType(vKey)}
                                    className={`btn btn-sm py-1 px-2.5 ${isSelected ? 'btn-primary active fw-bold text-white' : 'btn-outline-light'}`}
                                    style={{
                                        fontSize: '0.78rem',
                                        backgroundColor: isSelected ? '#b87554' : 'rgba(255, 255, 255, 0.08)',
                                        borderColor: isSelected ? '#b87554' : 'rgba(221, 190, 169, 0.45)',
                                        color: isSelected ? '#ffffff' : '#fff2e6',
                                        fontWeight: isSelected ? '700' : '600'
                                    }}
                                >
                                    {conf.icon} {vKey}
                                </button>
                            );
                        })}
                    </div>

                    {/* Camera Presets */}
                    <div className="d-none d-lg-flex gap-1">
                        {[
                            { label: 'Front', pos: [0, 1.6, 4.2] },
                            { label: 'Side', pos: [-4.2, 1.6, 0] },
                            { label: 'Rear', pos: [0, 1.6, -4.2] },
                            { label: 'Top', pos: [0, 5.5, 0.1] }
                        ].map(cam => (
                            <button
                                key={cam.label}
                                type="button"
                                className="btn btn-outline-light btn-sm py-1 px-2"
                                style={{
                                    fontSize: '0.75rem',
                                    backgroundColor: 'rgba(255, 255, 255, 0.08)',
                                    borderColor: 'rgba(221, 190, 169, 0.45)',
                                    color: '#fff2e6',
                                    fontWeight: '500'
                                }}
                                onClick={() => setCameraView(...cam.pos)}
                            >
                                {cam.label}
                            </button>
                        ))}
                    </div>
                </div>
            </div>

            {/* 3D Canvas Viewport Container */}
            <div 
                className="position-relative bg-dark"
                style={{ height: '420px', width: '100%', cursor: 'grab' }}
            >
                <ErrorBoundary
                    onReset={handleRestartEngine}
                    fallback={(err, reset) => (
                        <div className="d-flex flex-column align-items-center justify-content-center h-100 bg-dark text-white p-4 text-center">
                            <div className="display-6 mb-2">🚗</div>
                            <h6 className="fw-bold text-warning mb-1">3D Graphics Acceleration Suspended</h6>
                            <p className="text-muted small mb-3" style={{ maxWidth: '380px' }}>
                                The WebGL graphics context encountered a driver reset. You can restart the 3D engine below or continue selecting inspection zones from the table.
                            </p>
                            <button 
                                type="button" 
                                className="btn btn-outline-info btn-sm px-4 shadow-sm"
                                onClick={() => {
                                    handleRestartEngine();
                                    reset();
                                }}
                            >
                                🔄 Restart 3D Engine
                            </button>
                        </div>
                    )}
                >
                    {webglLost ? (
                        <div className="d-flex flex-column align-items-center justify-content-center h-100 bg-dark text-white p-4 text-center">
                            <div className="display-6 mb-2">🔄</div>
                            <h6 className="fw-bold text-info mb-1">WebGL 3D Context Paused</h6>
                            <p className="text-muted small mb-3" style={{ maxWidth: '380px' }}>
                                The browser paused 3D GPU resources. Click below to resume the interactive vehicle view.
                            </p>
                            <button 
                                type="button" 
                                className="btn btn-primary btn-sm px-4 shadow"
                                onClick={handleRestartEngine}
                            >
                                ⚡ Resume 3D View
                            </button>
                        </div>
                    ) : (
                        <Canvas 
                            key={canvasKey}
                            camera={{ position: activeConfig.camera, fov: 45 }}
                            style={{ background: 'radial-gradient(circle at center, #352e2a 0%, #1a1716 100%)' }}
                            gl={{ 
                                antialias: true, 
                                powerPreference: 'default',
                                failIfMajorPerformanceCaveat: false,
                                preserveDrawingBuffer: false,
                            }}
                            onCreated={({ gl }) => {
                                const dom = gl.domElement;
                                const onContextLost = (e) => {
                                    e.preventDefault(); // Prevents browser from permanently dropping context
                                    console.warn('[3D Canvas] WebGL context lost. Gracefully preventing crash...');
                                    setWebglLost(true);
                                };
                                const onContextRestored = () => {
                                    console.info('[3D Canvas] WebGL context restored.');
                                    setWebglLost(false);
                                    setCanvasKey(k => k + 1);
                                };
                                dom.addEventListener('webglcontextlost', onContextLost, false);
                                dom.addEventListener('webglcontextrestored', onContextRestored, false);
                            }}
                        >
                            {/* Studio Lighting Rig */}
                            <ambientLight intensity={0.75} />
                            <directionalLight position={[10, 15, 10]} intensity={1.8} castShadow />
                            <directionalLight position={[-10, 12, -10]} intensity={1.0} />
                            <directionalLight position={[0, -5, 0]} intensity={0.3} />
                            <pointLight position={[0, 4, 0]} intensity={0.8} />

                            {/* Drei Studio Environment Map for Specular Paint & Glass Reflections */}
                            <Suspense fallback={null}>
                                <Environment preset="city" />
                            </Suspense>

                            {/* Real Photorealistic 3D GLB Models */}
                            <Suspense fallback={<LoadingSpinner3D label={`Loading ${activeConfig.label}...`} />}>
                                {activeType === '2-Wheeler' && <MotorcycleRealModel />}
                                {activeType === '4-Wheeler' && <CarRealModel />}
                                {activeType === 'Commercial' && <CommercialRealModel />}
                            </Suspense>

                            {/* Realistic Ground Contact Shadows (frames={1} renders once to save GPU memory) */}
                            <ContactShadows 
                                position={[0, 0, 0]} 
                                opacity={0.65} 
                                scale={10} 
                                blur={2.0} 
                                far={4.0} 
                                resolution={512}
                                frames={1}
                            />

                            {/* Render Non-Overlapping Compact Hotspot Pins */}
                            {Object.entries(activeConfig.hotspots).map(([zoneKey, loc], idx) => {
                                const spotData = hotspotsByZone[zoneKey];
                                const isSelected = currentSelectedZone === zoneKey;
                                const isHovered = hoveredZone === zoneKey;
                                const isVisibleIn3D = allowMapping || Boolean(spotData?.photoUrl) || isSelected || isHovered;
                                if (!isVisibleIn3D) return null;

                                return (
                                    <HotspotMarker 
                                        key={zoneKey}
                                        index={idx}
                                        zoneKey={zoneKey}
                                        loc={loc}
                                        data={spotData}
                                        isSelected={isSelected}
                                        isHovered={isHovered}
                                        onHover={(zKey) => setHoveredZone(zKey)}
                                        onClick={(zone, data) => handleHotspotSelect(zone, data)}
                                    />
                                );
                            })}

                            <CameraRig 
                                controlsRef={controlsRef} 
                                cameraGoal={cameraGoal} 
                                isAnimatingRef={isAnimatingRef} 
                            />

                            <OrbitControls 
                                ref={controlsRef} 
                                enableDamping={true}
                                dampingFactor={0.08}
                                minDistance={1.8}
                                maxDistance={9.5}
                                maxPolarAngle={Math.PI / 2 + 0.05}
                                onStart={() => {
                                    isAnimatingRef.current = false;
                                }}
                                makeDefault
                            />
                        </Canvas>
                    )}
                </ErrorBoundary>

                {/* Floating Active Zone HUD */}
                {activeZoneKey && activeZoneLoc && (
                    <div 
                        className="position-absolute top-0 start-50 translate-middle-x mt-2 badge bg-dark bg-opacity-85 text-white border border-secondary px-3 py-1 shadow-sm d-flex align-items-center gap-2"
                        style={{ fontSize: '0.78rem', pointerEvents: 'none', zIndex: 10 }}
                    >
                        <span>{activeZoneData?.photoUrl ? '📷' : '📍'}</span>
                        <span className="fw-bold">{activeZoneData?.label || activeZoneLoc.label}</span>
                        <span className="text-secondary">|</span>
                        <span className={activeZoneData?.photoUrl ? 'text-warning' : 'text-info'}>
                            {activeZoneData?.photoUrl 
                                ? `Photo Linked (${activeZoneData.severity || 'Moderate'})` 
                                : allowMapping ? 'Click pin to map photo' : 'Selected Zone'}
                        </span>
                    </div>
                )}

                {/* Overlay Instruction Badge at Bottom */}
                <div 
                    className="position-absolute bottom-0 start-50 translate-middle-x mb-2 badge bg-dark bg-opacity-75 text-white border border-secondary shadow-sm"
                    style={{ fontSize: '0.72rem', pointerEvents: 'none' }}
                >
                    {allowMapping 
                        ? 'Rotate 360° • Click any circular pin (1, 2, 3...) to inspect & link photo' 
                        : 'Rotate 360° • Click any zone pin below or on the model to focus that side'}
                </div>
            </div>

            {/* Interactive Hotspot Quick-Select Ribbon */}
            <div className="card-footer bg-white border-top py-2">
                <div className="d-flex flex-wrap align-items-center justify-content-between gap-2">
                    <small className="text-muted fw-bold">
                        {activeType.toUpperCase()} ZONES:
                    </small>
                    <div className="d-flex flex-wrap gap-1">
                        {Object.entries(activeConfig.hotspots).map(([key, loc], idx) => {
                            const spot = hotspotsByZone[key];
                            const hasDamage = Boolean(spot?.photoUrl);
                            const isSelected = currentSelectedZone === key;
                            const isHovered = hoveredZone === key;

                            return (
                                <button
                                    key={key}
                                    type="button"
                                    onClick={() => handleHotspotSelect(key, spot || { zone: key, label: loc.label })}
                                    onMouseEnter={() => setHoveredZone(key)}
                                    onMouseLeave={() => setHoveredZone(null)}
                                    className={`btn btn-sm py-1 px-2 ${
                                        isSelected 
                                            ? 'btn-primary fw-bold' 
                                            : isHovered
                                                ? 'btn-secondary text-white'
                                                : hasDamage 
                                                    ? 'btn-outline-danger' 
                                                    : 'btn-outline-secondary'
                                    }`}
                                    style={{ fontSize: '0.75rem' }}
                                >
                                    <span className="badge bg-dark bg-opacity-25 me-1">{idx + 1}</span>
                                    {hasDamage ? '📷' : '📍'} {loc.label}
                                </button>
                            );
                        })}
                    </div>
                </div>
            </div>
        </div>
    );
};

export default VehicleInspectionCanvas;
