import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { TeamKit } from '../../types';
import { playSFX } from '../../utils/core/coreServices';
import { Sparkles, Camera, RotateCcw, Volume2, Award } from 'lucide-react';

interface MatchCelebration3DProps {
    winningTeamName: string;
    winningTeamColor?: string;
    winningKit?: TeamKit;
    trophyTitle?: string;
    marginText?: string;
    motmName?: string;
    isTrophyWin?: boolean;
    onToggleSound?: () => void;
}

export const MatchCelebration3D: React.FC<MatchCelebration3DProps> = ({
    winningTeamName,
    winningTeamColor = '#f59e0b',
    winningKit,
    trophyTitle = 'Championship Trophy',
    marginText = 'Sensational Victory!',
    motmName,
    isTrophyWin: initialTrophyWin = false
}) => {
    const mountRef = useRef<HTMLDivElement>(null);
    const [cameraMode, setCameraMode] = useState<'orbit' | 'trophy' | 'sky'>('orbit');
    const [celebrationType, setCelebrationType] = useState<'match' | 'trophy'>(initialTrophyWin ? 'trophy' : 'match');
    const [fireworksCount, setFireworksCount] = useState(0);
    const [webGlSupported, setWebGlSupported] = useState(true);

    const isTrophy = celebrationType === 'trophy';

    const animationFrameRef = useRef<number | null>(null);
    const sceneRef = useRef<THREE.Scene | null>(null);
    const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
    const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
    const fireworksListRef = useRef<any[]>([]);

    const primaryColor = winningKit?.primaryColor || winningTeamColor || '#f59e0b';
    const secondaryColor = winningKit?.secondaryColor || '#1e293b';

    // Manual fireworks trigger
    const triggerFireworkBurst = () => {
        playSFX('firework');
        setFireworksCount(c => c + 1);

        if (!sceneRef.current) return;
        const scene = sceneRef.current;

        const colors = [primaryColor, '#f59e0b', '#ef4444', '#10b981', '#3b82f6', '#ec4899', '#ffffff'];
        const burstColor = new THREE.Color(colors[Math.floor(Math.random() * colors.length)]);

        const startX = (Math.random() - 0.5) * 40;
        const startZ = (Math.random() - 0.5) * 40;
        const burstY = 18 + Math.random() * 14;

        const particleCount = 80;
        const geo = new THREE.BufferGeometry();
        const positions = new Float32Array(particleCount * 3);
        const velocities: THREE.Vector3[] = [];

        for (let i = 0; i < particleCount; i++) {
            positions[i * 3] = startX;
            positions[i * 3 + 1] = burstY;
            positions[i * 3 + 2] = startZ;

            const u = Math.random();
            const v = Math.random();
            const theta = u * 2.0 * Math.PI;
            const phi = Math.acos(2.0 * v - 1.0);
            const speed = 0.2 + Math.random() * 0.45;

            velocities.push(new THREE.Vector3(
                speed * Math.sin(phi) * Math.cos(theta),
                speed * Math.sin(phi) * Math.sin(theta),
                speed * Math.cos(phi)
            ));
        }

        geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));

        const mat = new THREE.PointsMaterial({
            color: burstColor,
            size: 0.45,
            transparent: true,
            opacity: 1.0,
            blending: THREE.AdditiveBlending
        });

        const points = new THREE.Points(geo, mat);
        scene.add(points);

        fireworksListRef.current.push({
            points,
            positions,
            velocities,
            life: 1.0,
            decay: 0.015 + Math.random() * 0.01
        });
    };

    useEffect(() => {
        const container = mountRef.current;
        if (!container) return;

        // Check WebGL availability
        try {
            const testCanvas = document.createElement('canvas');
            const gl = testCanvas.getContext('webgl') || testCanvas.getContext('experimental-webgl');
            if (!gl) {
                setWebGlSupported(false);
                return;
            }
        } catch (e) {
            setWebGlSupported(false);
            return;
        }

        const width = container.clientWidth || 600;
        const height = container.clientHeight || 420;

        // 1. Scene
        const scene = new THREE.Scene();
        sceneRef.current = scene;
        scene.background = new THREE.Color('#040b18');
        scene.fog = new THREE.Fog('#040b18', 110, 230);

        // 2. Camera
        const camera = new THREE.PerspectiveCamera(48, width / height, 0.1, 300);
        cameraRef.current = camera;
        camera.position.set(0, 7, 22);

        // 3. Renderer
        const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
        rendererRef.current = renderer;
        renderer.setSize(width, height);
        renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
        renderer.shadowMap.enabled = true;
        renderer.shadowMap.type = THREE.PCFSoftShadowMap;
        renderer.toneMapping = THREE.ACESFilmicToneMapping;
        renderer.toneMappingExposure = 0.96;
        container.innerHTML = '';
        container.appendChild(renderer.domElement);

        // 4. Lights
        const hemiLight = new THREE.HemisphereLight('#60a5fa', '#072a15', 0.48);
        scene.add(hemiLight);

        // Four stadium corner floodlights
        const lightPositions = [
            { x: 30, y: 35, z: 30 },
            { x: -30, y: 35, z: 30 },
            { x: 30, y: 35, z: -30 },
            { x: -30, y: 35, z: -30 }
        ];

        lightPositions.forEach((pos, idx) => {
            const spot = new THREE.SpotLight(idx % 2 === 0 ? '#f8fafc' : primaryColor, 2.0);
            spot.position.set(pos.x, pos.y, pos.z);
            spot.target.position.set(0, 2, 0);
            spot.angle = Math.PI / 4;
            spot.penumbra = 0.4;
            spot.castShadow = true;
            scene.add(spot);
            scene.add(spot.target);

            // Light tower mast + glowing floodlight head
            const tower = new THREE.Mesh(
                new THREE.CylinderGeometry(0.3, 0.5, 35, 8),
                new THREE.MeshStandardMaterial({ color: '#1e293b', metalness: 0.8 })
            );
            tower.position.set(pos.x, 17.5, pos.z);
            scene.add(tower);

            const bulbBank = new THREE.Mesh(
                new THREE.BoxGeometry(3.2, 1.6, 0.6),
                new THREE.MeshBasicMaterial({ color: '#f8fafc' })
            );
            bulbBank.position.set(pos.x, 35, pos.z);
            bulbBank.lookAt(0, 2, 0);
            scene.add(bulbBank);
        });

        // 5. Pitch & Stadium Ground
        const groundGeo = new THREE.CircleGeometry(55, 64);
        const groundMat = new THREE.MeshStandardMaterial({
            color: '#105c2e',
            roughness: 0.9,
            metalness: 0.02
        });
        const groundMesh = new THREE.Mesh(groundGeo, groundMat);
        groundMesh.rotation.x = -Math.PI / 2;
        groundMesh.receiveShadow = true;
        scene.add(groundMesh);

        // Center Pitch Strip
        const pitchGeo = new THREE.PlaneGeometry(3.6, 20);
        const pitchMat = new THREE.MeshStandardMaterial({
            color: '#b5894b',
            roughness: 0.92
        });
        const pitchMesh = new THREE.Mesh(pitchGeo, pitchMat);
        pitchMesh.rotation.x = -Math.PI / 2;
        pitchMesh.position.y = 0.02;
        scene.add(pitchMesh);

        // Crease markings
        const creaseGeo = new THREE.PlaneGeometry(3.2, 0.08);
        const creaseMat = new THREE.MeshBasicMaterial({ color: '#ffffff' });
        const poppingCrease1 = new THREE.Mesh(creaseGeo, creaseMat);
        poppingCrease1.rotation.x = -Math.PI / 2;
        poppingCrease1.position.set(0, 0.03, 8.5);
        scene.add(poppingCrease1);

        const poppingCrease2 = new THREE.Mesh(creaseGeo, creaseMat);
        poppingCrease2.rotation.x = -Math.PI / 2;
        poppingCrease2.position.set(0, 0.03, -8.5);
        scene.add(poppingCrease2);

        // 6. Stadium Stands Ring
        const stadiumOuterGeo = new THREE.CylinderGeometry(58, 55, 12, 64, 1, true);
        const stadiumOuterMat = new THREE.MeshStandardMaterial({
            color: '#0f172a',
            roughness: 0.7,
            side: THREE.BackSide
        });
        const stadiumOuter = new THREE.Mesh(stadiumOuterGeo, stadiumOuterMat);
        stadiumOuter.position.y = 6;
        scene.add(stadiumOuter);

        // 7. Victory Stage / Podium (Trophy Win vs Match Win)
        const podiumGroup = new THREE.Group();
        let trophyGroup: THREE.Group | null = null;

        if (isTrophy) {
            // GRAND CHAMPIONSHIP PODIUM
            const stageGeo = new THREE.CylinderGeometry(3.2, 3.6, 0.8, 24);
            const stageMat = new THREE.MeshStandardMaterial({
                color: '#0284c7',
                metalness: 0.6,
                roughness: 0.3
            });
            const stageMesh = new THREE.Mesh(stageGeo, stageMat);
            stageMesh.position.y = 0.4;
            podiumGroup.add(stageMesh);

            // Center Trophy Pedestal
            const pedestalMesh = new THREE.Mesh(
                new THREE.CylinderGeometry(0.8, 1.0, 1.2, 16),
                new THREE.MeshStandardMaterial({ color: '#1e293b', metalness: 0.8, roughness: 0.2 })
            );
            pedestalMesh.position.y = 1.4;
            podiumGroup.add(pedestalMesh);

            // 8. Golden Championship Trophy
            trophyGroup = new THREE.Group();
            trophyGroup.position.set(0, 2.0, 0);

            // Trophy Base
            const trophyBase = new THREE.Mesh(
                new THREE.CylinderGeometry(0.35, 0.42, 0.25, 16),
                new THREE.MeshStandardMaterial({ color: '#0f172a', metalness: 0.9 })
            );
            trophyGroup.add(trophyBase);

            // Trophy Stem
            const trophyStem = new THREE.Mesh(
                new THREE.CylinderGeometry(0.12, 0.18, 0.6, 16),
                new THREE.MeshStandardMaterial({ color: '#fbbf24', metalness: 0.95, roughness: 0.1 })
            );
            trophyStem.position.y = 0.4;
            trophyGroup.add(trophyStem);

            // Trophy Golden Cup
            const trophyCup = new THREE.Mesh(
                new THREE.CylinderGeometry(0.48, 0.16, 0.75, 24),
                new THREE.MeshStandardMaterial({ color: '#f59e0b', metalness: 0.95, roughness: 0.1 })
            );
            trophyCup.position.y = 0.95;
            trophyGroup.add(trophyCup);

            // Golden Cricket Ball on Trophy Top
            const trophyBall = new THREE.Mesh(
                new THREE.SphereGeometry(0.24, 16, 16),
                new THREE.MeshStandardMaterial({ color: '#fbbf24', metalness: 0.98, roughness: 0.05 })
            );
            trophyBall.position.y = 1.5;
            trophyGroup.add(trophyBall);

            // Trophy Handles
            const handleGeo = new THREE.TorusGeometry(0.24, 0.04, 8, 16, Math.PI);
            const handleMat = new THREE.MeshStandardMaterial({ color: '#fbbf24', metalness: 0.95 });
            const leftHandle = new THREE.Mesh(handleGeo, handleMat);
            leftHandle.rotation.z = Math.PI / 2;
            leftHandle.position.set(-0.48, 0.95, 0);
            trophyGroup.add(leftHandle);

            const rightHandle = new THREE.Mesh(handleGeo, handleMat);
            rightHandle.rotation.z = -Math.PI / 2;
            rightHandle.position.set(0.48, 0.95, 0);
            trophyGroup.add(rightHandle);

            podiumGroup.add(trophyGroup);
            scene.add(podiumGroup);
        } else {
            // REGULAR MATCH WIN: Pitch Victory Huddle & MOTM Award Plaque (NO Trophy Podium)
            const carpetGeo = new THREE.PlaneGeometry(3.0, 1.8);
            const carpetMat = new THREE.MeshStandardMaterial({ color: '#047857', roughness: 0.8 });
            const carpetMesh = new THREE.Mesh(carpetGeo, carpetMat);
            carpetMesh.rotation.x = -Math.PI / 2;
            carpetMesh.position.set(0, 0.04, 0);
            scene.add(carpetMesh);

            // Player of the Match Cheque / Award Plaque
            const awardStand = new THREE.Group();
            awardStand.position.set(0, 0, 0);
            const plaque = new THREE.Mesh(
                new THREE.BoxGeometry(1.2, 0.7, 0.05),
                new THREE.MeshStandardMaterial({ color: '#fbbf24', metalness: 0.8, roughness: 0.2 })
            );
            plaque.position.y = 0.8;
            plaque.rotation.x = -0.15;
            awardStand.add(plaque);
            scene.add(awardStand);
        }

        // 9. Celebrating Players (Procedural low-poly rigged celebratory figures)
        const playersGroup = new THREE.Group();
        const playerAngles = [0, 0.6, 1.2, 1.8, 2.5, 3.1, 3.8, 4.4, 5.0, 5.7];
        const playerObjects: { mesh: THREE.Group; jumpOffset: number; jumpSpeed: number }[] = [];

        playerAngles.forEach((angle, pIdx) => {
            const pGroup = new THREE.Group();
            const radius = 2.4;
            pGroup.position.set(Math.cos(angle) * radius, 0.8, Math.sin(angle) * radius);
            pGroup.lookAt(0, 1.5, 0);

            // Legs
            const legMat = new THREE.MeshStandardMaterial({ color: secondaryColor });
            const leftLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.8), legMat);
            leftLeg.position.set(-0.12, 0.4, 0);
            pGroup.add(leftLeg);

            const rightLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.8), legMat);
            rightLeg.position.set(0.12, 0.4, 0);
            pGroup.add(rightLeg);

            // Torso (Team Primary Color)
            const torsoMat = new THREE.MeshStandardMaterial({ color: primaryColor });
            const torso = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.65, 0.22), torsoMat);
            torso.position.y = 1.1;
            pGroup.add(torso);

            // Head
            const head = new THREE.Mesh(
                new THREE.SphereGeometry(0.16, 12, 12),
                new THREE.MeshStandardMaterial({ color: '#fcd34d' })
            );
            head.position.y = 1.55;
            pGroup.add(head);

            // Cap / Helmet
            const cap = new THREE.Mesh(
                new THREE.CylinderGeometry(0.18, 0.18, 0.08, 12),
                new THREE.MeshStandardMaterial({ color: primaryColor })
            );
            cap.position.y = 1.68;
            pGroup.add(cap);

            // Raised Arms (Celebration fist pump)
            const armMat = new THREE.MeshStandardMaterial({ color: primaryColor });
            const leftArm = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.5), armMat);
            leftArm.position.set(-0.28, 1.45, 0);
            leftArm.rotation.z = Math.PI / 4;
            pGroup.add(leftArm);

            const rightArm = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.5), armMat);
            rightArm.position.set(0.28, 1.45, 0);
            rightArm.rotation.z = -Math.PI / 4;
            pGroup.add(rightArm);

            playersGroup.add(pGroup);
            playerObjects.push({
                mesh: pGroup,
                jumpOffset: pIdx * 0.7,
                jumpSpeed: 2.8 + (pIdx % 3) * 0.5
            });
        });

        scene.add(playersGroup);

        // 10. Continuous Confetti Particle System
        const confettiCount = 180;
        const confettiGeo = new THREE.PlaneGeometry(0.25, 0.14);
        const confettiColors = [primaryColor, '#fbbf24', '#ffffff', '#38bdf8', '#f43f5e', '#a855f7'];
        const confettiMeshes: THREE.Mesh[] = [];

        for (let i = 0; i < confettiCount; i++) {
            const mat = new THREE.MeshBasicMaterial({
                color: confettiColors[i % confettiColors.length],
                side: THREE.DoubleSide
            });
            const mesh = new THREE.Mesh(confettiGeo, mat);
            mesh.position.set(
                (Math.random() - 0.5) * 35,
                3 + Math.random() * 22,
                (Math.random() - 0.5) * 35
            );
            mesh.rotation.set(Math.random() * Math.PI, Math.random() * Math.PI, Math.random() * Math.PI);
            scene.add(mesh);
            confettiMeshes.push(mesh);
        }

        // Automatic interval fireworks
        const fireworkInterval = setInterval(() => {
            triggerFireworkBurst();
        }, 1600);

        // Animation Loop
        let clock = 0;
        const animate = () => {
            clock += 0.016;

            // Camera movement according to mode
            if (cameraRef.current) {
                if (cameraMode === 'orbit') {
                    const radius = 18;
                    camera.position.x = Math.sin(clock * 0.35) * radius;
                    camera.position.z = Math.cos(clock * 0.35) * radius;
                    camera.position.y = 6.5 + Math.sin(clock * 0.2) * 1.5;
                    camera.lookAt(0, 2.2, 0);
                } else if (cameraMode === 'trophy') {
                    camera.position.set(0, 3.2, 4.8);
                    camera.lookAt(0, 2.8, 0);
                } else if (cameraMode === 'sky') {
                    camera.position.set(0, 28, 18);
                    camera.lookAt(0, 1, 0);
                }
            }

            // Trophy gentle rotation & glow
            if (trophyGroup) {
                trophyGroup.rotation.y = clock * 0.8;
            }

            // Player cheering & jumping physics
            playerObjects.forEach(p => {
                const jump = Math.max(0, Math.sin(clock * p.jumpSpeed + p.jumpOffset));
                p.mesh.position.y = 0.8 + jump * 0.45;
                p.mesh.rotation.y += Math.sin(clock * 2 + p.jumpOffset) * 0.02;
            });

            // Falling confetti physics
            confettiMeshes.forEach(c => {
                c.position.y -= 0.08;
                c.rotation.x += 0.04;
                c.rotation.y += 0.05;
                c.rotation.z += 0.03;
                if (c.position.y < 0.2) {
                    c.position.y = 20 + Math.random() * 5;
                    c.position.x = (Math.random() - 0.5) * 35;
                    c.position.z = (Math.random() - 0.5) * 35;
                }
            });

            // Update active fireworks particles
            const activeFireworks = fireworksListRef.current;
            for (let f = activeFireworks.length - 1; f >= 0; f--) {
                const fw = activeFireworks[f];
                fw.life -= fw.decay;

                const positions = fw.positions;
                const vels = fw.velocities;
                const pCount = vels.length;

                for (let i = 0; i < pCount; i++) {
                    positions[i * 3] += vels[i].x;
                    positions[i * 3 + 1] += vels[i].y;
                    positions[i * 3 + 2] += vels[i].z;

                    // Gravity pull
                    vels[i].y -= 0.008;
                    vels[i].x *= 0.98;
                    vels[i].z *= 0.98;
                }

                fw.points.geometry.attributes.position.needsUpdate = true;
                fw.points.material.opacity = Math.max(0, fw.life);

                if (fw.life <= 0) {
                    scene.remove(fw.points);
                    fw.points.geometry.dispose();
                    fw.points.material.dispose();
                    activeFireworks.splice(f, 1);
                }
            }

            renderer.render(scene, camera);
            animationFrameRef.current = requestAnimationFrame(animate);
        };

        animate();

        // Resize handler
        const handleResize = () => {
            if (!container || !renderer || !camera) return;
            const w = container.clientWidth || 600;
            const h = container.clientHeight || 420;
            camera.aspect = w / h;
            camera.updateProjectionMatrix();
            renderer.setSize(w, h);
        };

        window.addEventListener('resize', handleResize);

        return () => {
            clearInterval(fireworkInterval);
            window.removeEventListener('resize', handleResize);
            if (animationFrameRef.current) {
                cancelAnimationFrame(animationFrameRef.current);
            }
            if (rendererRef.current && rendererRef.current.domElement) {
                rendererRef.current.dispose();
            }
        };
    }, [cameraMode, primaryColor, secondaryColor, celebrationType, isTrophy]);

    if (!webGlSupported) {
        return (
            <div className="w-full h-80 flex flex-col items-center justify-center bg-slate-950 text-white rounded-xl p-6 text-center border border-amber-500/30">
                <Award className="w-16 h-16 text-amber-400 mb-3 animate-bounce" />
                <h3 className="text-xl font-black text-amber-400 uppercase tracking-tight">{winningTeamName} {isTrophy ? 'ARE THE TOURNAMENT CHAMPIONS!' : 'WIN THE MATCH!'}</h3>
                <p className="text-sm text-slate-300 mt-1">{marginText}</p>
                <div className="mt-4 inline-flex items-center gap-2 px-4 py-2 bg-amber-500 text-slate-950 font-bold rounded-lg text-xs">
                    <span>🏆 3D Visualizer Fallback Mode Active</span>
                </div>
            </div>
        );
    }

    return (
        <div className="relative w-full h-[380px] sm:h-[460px] bg-slate-950 rounded-2xl overflow-hidden border border-teal-500/30 shadow-2xl select-none group">
            {/* 3D WebGL Canvas Container */}
            <div ref={mountRef} className="w-full h-full cursor-grab active:cursor-grabbing" />

            {/* Stadium Top Overlay Header */}
            <div className="absolute top-3 left-3 right-3 flex flex-wrap items-center justify-between gap-2 pointer-events-none z-10">
                <div className="flex items-center gap-2.5 bg-slate-950/85 backdrop-blur-md px-3.5 py-1.5 rounded-xl border border-slate-800 shadow-lg">
                    <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-ping" />
                    <div>
                        <p className="text-[10px] uppercase font-black tracking-widest text-teal-400">
                            3D STADIUM CELEBRATIONS • {isTrophy ? '🏆 TROPHY LIFT' : '🏅 MATCH VICTORY'}
                        </p>
                        <h4 className="text-xs sm:text-sm font-black text-white italic">
                            {winningTeamName} {isTrophy ? 'HOISTS THE TROPHY!' : 'TEAM HUDDLE & HIGH-FIVES'}
                        </h4>
                    </div>
                </div>

                {/* Celebration Switcher & Camera Mode Selectors */}
                <div className="flex items-center gap-2 pointer-events-auto">
                    {/* Explicit Trophy vs Match Win Toggle */}
                    <div className="flex items-center bg-slate-950/90 backdrop-blur-md p-1 rounded-xl border border-slate-800 shadow-lg">
                        <button
                            onClick={() => { setCelebrationType('match'); playSFX('click'); }}
                            className={`px-2.5 py-1 rounded-lg text-[10px] font-black uppercase transition-all flex items-center gap-1 ${!isTrophy ? 'bg-emerald-500 text-slate-950 shadow-md font-black' : 'text-slate-400 hover:text-white'}`}
                            title="Regular match victory celebration on pitch"
                        >
                            <span>🏅 Match Win</span>
                        </button>
                        <button
                            onClick={() => { setCelebrationType('trophy'); playSFX('celebration'); }}
                            className={`px-2.5 py-1 rounded-lg text-[10px] font-black uppercase transition-all flex items-center gap-1 ${isTrophy ? 'bg-amber-400 text-slate-950 shadow-md font-black' : 'text-slate-400 hover:text-white'}`}
                            title="Tournament Championship trophy lift on podium"
                        >
                            <span>🏆 Trophy Win</span>
                        </button>
                    </div>

                    {/* Camera Mode Selectors */}
                    <div className="flex items-center gap-1 bg-slate-950/90 backdrop-blur-md p-1 rounded-xl border border-slate-800 shadow-lg">
                        <button
                            onClick={() => setCameraMode('orbit')}
                            className={`px-2 py-1 rounded-lg text-[10px] font-bold uppercase transition-all flex items-center gap-1 ${cameraMode === 'orbit' ? 'bg-teal-500 text-slate-950 font-black' : 'text-slate-400 hover:text-white'}`}
                            title="Cinematic Orbit Camera"
                        >
                            <RotateCcw className="w-3 h-3" />
                            <span>Orbit</span>
                        </button>
                        {isTrophy && (
                            <button
                                onClick={() => setCameraMode('trophy')}
                                className={`px-2 py-1 rounded-lg text-[10px] font-bold uppercase transition-all flex items-center gap-1 ${cameraMode === 'trophy' ? 'bg-amber-400 text-slate-950 font-black' : 'text-slate-400 hover:text-white'}`}
                                title="Trophy Close-up View"
                            >
                                <Award className="w-3 h-3" />
                                <span>Trophy</span>
                            </button>
                        )}
                        <button
                            onClick={() => setCameraMode('sky')}
                            className={`px-2 py-1 rounded-lg text-[10px] font-bold uppercase transition-all flex items-center gap-1 ${cameraMode === 'sky' ? 'bg-cyan-400 text-slate-950 font-black' : 'text-slate-400 hover:text-white'}`}
                            title="Sky Stadium Overhead View"
                        >
                            <Camera className="w-3 h-3" />
                            <span>Sky Cam</span>
                        </button>
                    </div>
                </div>
            </div>

            {/* Bottom Celebration Badge and Actions */}
            <div className="absolute bottom-3 left-3 right-3 flex items-end justify-between pointer-events-none z-10">
                <div className="bg-gradient-to-r from-slate-950/90 via-slate-900/85 to-transparent backdrop-blur-md p-3 rounded-xl border border-slate-800/80 max-w-sm">
                    <div className="flex items-center gap-2 text-amber-400 font-extrabold text-xs uppercase tracking-wider mb-0.5">
                        <Sparkles className="w-3.5 h-3.5" />
                        <span>{isTrophy ? trophyTitle : 'Match Victory Honours'}</span>
                    </div>
                    <h3 className="text-sm sm:text-base font-black text-white italic tracking-tight">{marginText}</h3>
                    {motmName && (
                        <p className="text-[11px] text-teal-300 font-semibold mt-1">
                            Player of the Match: <span className="text-yellow-400 font-bold">{motmName}</span>
                        </p>
                    )}
                </div>

                <div className="pointer-events-auto flex items-center gap-2">
                    <button
                        onClick={triggerFireworkBurst}
                        className="bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-400 hover:to-orange-400 text-slate-950 font-black px-4 py-2 rounded-xl text-xs uppercase tracking-wider shadow-lg flex items-center gap-1.5 transition-all active:scale-95 cursor-pointer"
                    >
                        <Sparkles className="w-3.5 h-3.5" />
                        <span>Launch Fireworks!</span>
                    </button>
                </div>
            </div>
        </div>
    );
};

export default MatchCelebration3D;
