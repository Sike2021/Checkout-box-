// models/CricketUmpireRig.ts
import * as THREE from 'three';
import { UmpireTheme, UMPIRE_PRESETS, createUmpireShirtTexture } from '../textures/cricketAssetTextures';

export type UmpireRole = 'BOWLER_END' | 'SQUARE_LEG';
export type UmpireSignal = 'IDLE' | 'OUT' | 'FOUR' | 'SIX' | 'WIDE' | 'NO_BALL' | 'DEAD_BALL';

export class CricketUmpireRig {
  public root: THREE.Group;
  public role: UmpireRole;
  public activeSignal: UmpireSignal = 'IDLE';

  // Key Rig Joints
  public headGroup!: THREE.Group;
  public torsoGroup!: THREE.Group;
  public torsoMesh!: THREE.Mesh;
  public leftUpperArm!: THREE.Group;
  public leftLowerArm!: THREE.Group;
  public rightUpperArm!: THREE.Group;
  public rightLowerArm!: THREE.Group;
  public leftLegGroup!: THREE.Group;
  public rightLegGroup!: THREE.Group;
  public sunHatMesh!: THREE.Group;
  public capMesh!: THREE.Group;
  public clickerMesh!: THREE.Group;
  public dropShadowMesh!: THREE.Mesh;

  // Materials
  private shirtMat!: THREE.MeshStandardMaterial;
  private trouserMat!: THREE.MeshStandardMaterial;
  private skinMat!: THREE.MeshStandardMaterial;
  private hatMat!: THREE.MeshStandardMaterial;
  private shoeMat!: THREE.MeshStandardMaterial;
  private accentMat!: THREE.MeshStandardMaterial;
  private currentTheme: UmpireTheme;

  private headWearType: 'HAT' | 'CAP' = 'HAT';
  private signalTimer = 0;

  constructor(
    theme: UmpireTheme = UMPIRE_PRESETS.ICC_NEON,
    role: UmpireRole = 'BOWLER_END',
    headWear: 'HAT' | 'CAP' = 'HAT'
  ) {
    this.root = new THREE.Group();
    this.role = role;
    this.headWearType = headWear;
    this.currentTheme = theme;

    this.initMaterials(theme);
    this.buildSkeleton();
    this.applyIdleStance(role === 'BOWLER_END' ? 'bowler_end' : 'square_leg');
  }

  private initMaterials(theme: UmpireTheme) {
    const shirtTex = createUmpireShirtTexture(theme);

    this.shirtMat = new THREE.MeshStandardMaterial({
      map: shirtTex,
      roughness: 0.75,
      metalness: 0.05,
    });

    this.trouserMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(theme.trouserColor),
      roughness: 0.85,
      metalness: 0.02,
    });

    this.skinMat = new THREE.MeshStandardMaterial({
      color: 0xc68642, // Warm natural athletic skin tone
      roughness: 0.85,
      metalness: 0.02,
    });

    this.hatMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(theme.hatColor),
      roughness: 0.65,
    });

    this.shoeMat = new THREE.MeshStandardMaterial({
      color: 0x111827,
      roughness: 0.45,
    });

    this.accentMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(theme.accentColor),
      roughness: 0.5,
    });
  }

  private buildSkeleton() {
    // 1. Pelvis / Hips
    const pelvis = new THREE.Group();
    pelvis.position.y = 0.96;
    this.root.add(pelvis);

    const pelvisMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.165, 0.18, 16), this.trouserMat);
    pelvisMesh.castShadow = true;
    pelvis.add(pelvisMesh);

    // Leather Belt & Silver Buckle
    const beltMat = new THREE.MeshStandardMaterial({ color: 0x0a0a0a, roughness: 0.5 });
    const belt = new THREE.Mesh(new THREE.TorusGeometry(0.182, 0.018, 8, 24), beltMat);
    belt.rotation.x = Math.PI / 2;
    belt.position.y = 0.08;
    pelvis.add(belt);

    const buckleMat = new THREE.MeshStandardMaterial({ color: 0xd4d4d8, metalness: 0.8, roughness: 0.2 });
    const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.03, 0.02), buckleMat);
    buckle.position.set(0, 0.08, 0.185);
    pelvis.add(buckle);

    // Ball pouch on right hip
    const pouch = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.10, 0.06), beltMat);
    pouch.position.set(0.19, 0.02, 0);
    pelvis.add(pouch);

    // 2. Torso with Official Umpire Shirt
    this.torsoGroup = new THREE.Group();
    this.torsoGroup.position.set(0, 0.10, 0);
    pelvis.add(this.torsoGroup);

    // Athletic V-contoured torso
    const chestGeo = new THREE.CylinderGeometry(0.24, 0.18, 0.52, 16);
    this.torsoMesh = new THREE.Mesh(chestGeo, this.shirtMat);
    this.torsoMesh.position.y = 0.26;
    this.torsoMesh.castShadow = true;
    this.torsoMesh.receiveShadow = true;
    this.torsoGroup.add(this.torsoMesh);

    // 3D Ribbed Shirt Collar
    const collarMat = new THREE.MeshStandardMaterial({ color: this.currentTheme.collarColor, roughness: 0.6 });
    const collar = new THREE.Mesh(new THREE.TorusGeometry(0.10, 0.022, 8, 24), collarMat);
    collar.rotation.x = Math.PI * 0.46;
    collar.position.set(0, 0.51, 0.02);
    this.torsoGroup.add(collar);

    // Neck
    const neckMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.075, 0.11, 14), this.skinMat);
    neckMesh.position.y = 0.55;
    this.torsoGroup.add(neckMesh);

    // 3. Head & Facial Features
    this.headGroup = new THREE.Group();
    this.headGroup.position.set(0, 0.76, 0);
    this.torsoGroup.add(this.headGroup);

    const faceGeo = new THREE.SphereGeometry(0.165, 18, 18);
    const faceMesh = new THREE.Mesh(faceGeo, this.skinMat);
    faceMesh.castShadow = true;
    this.headGroup.add(faceMesh);

    // Nose & Brow Bridge
    const nose = new THREE.Mesh(new THREE.ConeGeometry(0.024, 0.065, 8), this.skinMat);
    nose.position.set(0, 0.01, 0.168);
    nose.rotation.x = Math.PI * 0.45;
    this.headGroup.add(nose);

    // Professional Umpire Sunglasses (UV Polarized)
    const glassMat = new THREE.MeshStandardMaterial({ color: 0x090d16, roughness: 0.1, metalness: 0.9 });
    const sunglasses = new THREE.Mesh(new THREE.BoxGeometry(0.168, 0.034, 0.035), glassMat);
    sunglasses.position.set(0, 0.045, 0.155);
    this.headGroup.add(sunglasses);

    // Ears
    const earGeo = new THREE.SphereGeometry(0.032, 8, 8);
    const leftEar = new THREE.Mesh(earGeo, this.skinMat);
    leftEar.position.set(-0.165, 0.02, 0);
    leftEar.scale.set(0.5, 1, 0.7);
    this.headGroup.add(leftEar);

    const rightEar = new THREE.Mesh(earGeo, this.skinMat);
    rightEar.position.set(0.165, 0.02, 0);
    rightEar.scale.set(0.5, 1, 0.7);
    this.headGroup.add(rightEar);

    // Headwear: Wide-Brim Sun Hat
    this.sunHatMesh = new THREE.Group();
    const hatBrim = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.018, 24), this.hatMat);
    hatBrim.position.y = 0.07;
    hatBrim.rotation.x = -0.04;
    this.sunHatMesh.add(hatBrim);

    const hatCrown = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.18, 0.14, 20), this.hatMat);
    hatCrown.position.set(0, 0.14, -0.01);
    this.sunHatMesh.add(hatCrown);

    // Dark Ribbon Band around Hat Crown
    const hatRibbon = new THREE.Mesh(new THREE.CylinderGeometry(0.182, 0.182, 0.03, 20), collarMat);
    hatRibbon.position.set(0, 0.09, -0.01);
    this.sunHatMesh.add(hatRibbon);
    this.headGroup.add(this.sunHatMesh);

    // Alternative Cap
    this.capMesh = new THREE.Group();
    const capDome = new THREE.Mesh(
      new THREE.SphereGeometry(0.178, 16, 16, 0, Math.PI * 2, 0, Math.PI * 0.52),
      this.hatMat
    );
    capDome.position.y = 0.04;
    this.capMesh.add(capDome);

    const capPeak = new THREE.Mesh(new THREE.BoxGeometry(0.20, 0.022, 0.16), this.hatMat);
    capPeak.position.set(0, -0.015, 0.17);
    capPeak.rotation.x = 0.16;
    this.capMesh.add(capPeak);

    const capBadge = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.01, 8), collarMat);
    capBadge.position.set(0, 0.05, 0.17);
    capBadge.rotation.x = Math.PI / 2;
    this.capMesh.add(capBadge);
    this.capMesh.visible = false;
    this.headGroup.add(this.capMesh);

    // 4. Arms
    this.leftUpperArm = this.createArm(-0.27, 'LEFT');
    this.rightUpperArm = this.createArm(0.27, 'RIGHT');
    this.torsoGroup.add(this.leftUpperArm);
    this.torsoGroup.add(this.rightUpperArm);

    // 5. Legs
    this.leftLegGroup = this.createLeg(-0.14);
    this.rightLegGroup = this.createLeg(0.14);
    this.root.add(this.leftLegGroup);
    this.root.add(this.rightLegGroup);

    // 6. Contact Drop Shadow
    const shadowGeo = new THREE.CircleGeometry(0.52, 24);
    const shadowMat = new THREE.MeshBasicMaterial({
      color: 0x000000,
      transparent: true,
      opacity: 0.42,
      depthWrite: false,
    });
    this.dropShadowMesh = new THREE.Mesh(shadowGeo, shadowMat);
    this.dropShadowMesh.rotation.x = -Math.PI / 2;
    this.dropShadowMesh.position.y = 0.01;
    this.root.add(this.dropShadowMesh);
  }

  private createArm(xOffset: number, side: 'LEFT' | 'RIGHT'): THREE.Group {
    const upperArm = new THREE.Group();
    upperArm.position.set(xOffset, 0.45, 0);

    // Shoulder sphere
    const shoulderMat = new THREE.MeshStandardMaterial({ color: this.currentTheme.secondaryColor, roughness: 0.7 });
    const shoulder = new THREE.Mesh(new THREE.SphereGeometry(0.076, 12, 12), shoulderMat);
    shoulder.position.set(side === 'LEFT' ? -0.02 : 0.02, 0, 0);
    upperArm.add(shoulder);

    // Upper arm sleeve (Capsule)
    const upperArmGeo = new THREE.CapsuleGeometry(0.052, 0.18, 8, 16);
    const upperArmMesh = new THREE.Mesh(upperArmGeo, this.shirtMat);
    upperArmMesh.position.y = -0.11;
    upperArmMesh.castShadow = true;
    upperArm.add(upperArmMesh);

    // Sleeve cuff
    const cuff = new THREE.Mesh(new THREE.TorusGeometry(0.056, 0.012, 8, 16), shoulderMat);
    cuff.rotation.x = Math.PI / 2;
    cuff.position.y = -0.17;
    upperArm.add(cuff);

    // Elbow Joint & Forearm
    const lowerArm = new THREE.Group();
    lowerArm.position.set(0, -0.22, 0);
    upperArm.add(lowerArm);

    const lowerArmGeo = new THREE.CapsuleGeometry(0.045, 0.18, 8, 16);
    const lowerArmMesh = new THREE.Mesh(lowerArmGeo, this.skinMat);
    lowerArmMesh.position.y = -0.10;
    lowerArmMesh.castShadow = true;
    lowerArm.add(lowerArmMesh);

    // Wristwatch on Left Arm
    if (side === 'LEFT') {
      const watchGeo = new THREE.TorusGeometry(0.046, 0.01, 8, 16);
      const watchMat = new THREE.MeshStandardMaterial({ color: 0x18181b, metalness: 0.8, roughness: 0.3 });
      const watch = new THREE.Mesh(watchGeo, watchMat);
      watch.rotation.x = Math.PI / 2;
      watch.position.y = -0.18;
      lowerArm.add(watch);

      const dial = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.01, 12), this.accentMat);
      dial.position.set(0, -0.18, 0.05);
      dial.rotation.x = Math.PI / 2;
      lowerArm.add(dial);
    }

    // Hand
    const hand = new THREE.Group();
    hand.position.set(0, -0.21, 0);
    lowerArm.add(hand);

    const palm = new THREE.Mesh(new THREE.BoxGeometry(0.056, 0.065, 0.026), this.skinMat);
    palm.castShadow = true;
    hand.add(palm);

    const fingers = new THREE.Mesh(new THREE.BoxGeometry(0.052, 0.038, 0.022), this.skinMat);
    fingers.position.set(0, -0.045, 0.003);
    hand.add(fingers);

    // Thumb
    const thumb = new THREE.Mesh(new THREE.CapsuleGeometry(0.012, 0.032, 4, 8), this.skinMat);
    thumb.position.set(side === 'LEFT' ? 0.032 : -0.032, -0.01, 0.005);
    thumb.rotation.z = side === 'LEFT' ? -0.4 : 0.4;
    hand.add(thumb);

    // Mechanical 6-ball counter clicker in Right Hand
    if (side === 'RIGHT') {
      const clicker = new THREE.Group();
      clicker.position.set(0, -0.035, 0.03);

      const bodyMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.7, roughness: 0.3 });
      const clickerBody = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.045, 12), bodyMat);
      clicker.add(clickerBody);

      const pushButton = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.015, 8), this.accentMat);
      pushButton.position.y = 0.028;
      clicker.add(pushButton);

      // Over count digit display
      const dialDisplay = new THREE.Mesh(new THREE.BoxGeometry(0.026, 0.014, 0.006), new THREE.MeshBasicMaterial({ color: 0xf8fafc }));
      dialDisplay.position.set(0, 0, 0.022);
      clicker.add(dialDisplay);

      this.clickerMesh = clicker;
      hand.add(clicker);
    }

    if (side === 'LEFT') {
      this.leftLowerArm = lowerArm;
    } else {
      this.rightLowerArm = lowerArm;
    }

    return upperArm;
  }

  private createLeg(xOffset: number): THREE.Group {
    const legGroup = new THREE.Group();
    legGroup.position.set(xOffset, 0.94, 0);

    // Thigh Capsule (Tailored black trousers)
    const thighGeo = new THREE.CapsuleGeometry(0.082, 0.36, 8, 16);
    const thigh = new THREE.Mesh(thighGeo, this.trouserMat);
    thigh.position.y = -0.22;
    thigh.castShadow = true;
    legGroup.add(thigh);

    // Knee joint & Shin Capsule
    const shinGeo = new THREE.CapsuleGeometry(0.072, 0.38, 8, 16);
    const shin = new THREE.Mesh(shinGeo, this.trouserMat);
    shin.position.y = -0.58;
    shin.castShadow = true;
    legGroup.add(shin);

    // Formal Umpire Athletic Shoes
    const shoeGroup = new THREE.Group();
    shoeGroup.position.set(0, -0.88, 0.04);

    // Shoe upper
    const shoeUpper = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.09, 0.28), this.shoeMat);
    shoeUpper.position.y = 0.045;
    shoeGroup.add(shoeUpper);

    // White sole trim
    const soleMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.6 });
    const sole = new THREE.Mesh(new THREE.BoxGeometry(0.146, 0.03, 0.29), soleMat);
    sole.position.y = 0.015;
    shoeGroup.add(sole);

    legGroup.add(shoeGroup);
    return legGroup;
  }

  // -------------------------------------------------------------
  // Postures & Signals
  // -------------------------------------------------------------

  public applyIdleStance(variant: 'bowler_end' | 'square_leg' | 'hands_behind' = 'bowler_end') {
    this.activeSignal = 'IDLE';

    // Reset base positions
    this.torsoGroup.rotation.set(0, 0, 0);
    this.torsoGroup.position.set(0, 0.10, 0);
    this.headGroup.rotation.set(0, 0, 0);
    this.leftLegGroup.rotation.set(0, 0, 0);
    this.rightLegGroup.rotation.set(0, 0, 0);

    if (variant === 'bowler_end') {
      // Bowler's end: Alert stance peering intently over stumps at crease line
      this.torsoGroup.position.y = 0.06;
      this.torsoGroup.rotation.x = 0.14; // slight forward lean
      this.headGroup.rotation.x = -0.10; // head upright focusing on striker

      // Arms relaxed by sides, right hand holding clicker forward
      this.leftUpperArm.rotation.set(0.1, 0, 0.12);
      this.leftLowerArm.rotation.set(-0.25, 0, 0);

      this.rightUpperArm.rotation.set(0.2, 0, -0.14);
      this.rightLowerArm.rotation.set(-0.45, 0, 0);

      this.leftLegGroup.rotation.x = 0.04;
      this.rightLegGroup.rotation.x = 0.04;
    } else if (variant === 'square_leg') {
      // Square leg: Sideways focus on batting crease
      this.torsoGroup.rotation.y = 0.25;
      this.headGroup.rotation.y = -0.25;
      this.torsoGroup.rotation.x = 0.08;

      // Hands clasped in front of belt
      this.leftUpperArm.rotation.set(-0.35, 0.2, 0.35);
      this.leftLowerArm.rotation.set(-0.8, 0.2, 0);

      this.rightUpperArm.rotation.set(-0.35, -0.2, -0.35);
      this.rightLowerArm.rotation.set(-0.8, -0.2, 0);
    } else {
      // Classic Hands Behind Back authoritative umpire posture
      this.torsoGroup.rotation.x = -0.05;
      this.leftUpperArm.rotation.set(-0.45, 0, -0.2);
      this.leftLowerArm.rotation.set(-0.6, -0.5, 0);

      this.rightUpperArm.rotation.set(-0.45, 0, 0.2);
      this.rightLowerArm.rotation.set(-0.6, 0.5, 0);
    }
  }

  /**
   * Classic OUT Signal: Decisive raised right index finger pointing to the sky!
   */
  public signalOut() {
    this.activeSignal = 'OUT';
    this.signalTimer = 0;

    // Upright proud posture
    this.torsoGroup.rotation.set(0, 0, 0);
    this.headGroup.rotation.set(0, 0, 0);

    // Right arm raised high with decisive vertical point
    this.rightUpperArm.rotation.set(Math.PI * 0.95, 0, 0.05);
    this.rightLowerArm.rotation.set(0, 0, 0);

    // Left arm resting firmly on waist
    this.leftUpperArm.rotation.set(-0.3, 0, 0.35);
    this.leftLowerArm.rotation.set(-0.8, 0.4, 0);
  }

  /**
   * Boundary FOUR Signal: Sweeping arm back and forth across torso
   */
  public signalFour() {
    this.activeSignal = 'FOUR';
    this.signalTimer = 0;

    this.torsoGroup.rotation.set(0, 0, 0);
    this.leftUpperArm.rotation.set(0.1, 0, 0.15);
    this.leftLowerArm.rotation.set(-0.2, 0, 0);

    // Arm prepared for sweep
    this.rightUpperArm.rotation.set(-0.4, 0.5, -0.7);
    this.rightLowerArm.rotation.set(-0.2, 0, 0);
  }

  /**
   * Boundary SIX Signal: Both arms raised straight overhead
   */
  public signalSix() {
    this.activeSignal = 'SIX';
    this.signalTimer = 0;

    this.torsoGroup.rotation.set(-0.06, 0, 0);
    this.headGroup.rotation.set(-0.15, 0, 0); // looking up

    // Both arms raised high
    this.leftUpperArm.rotation.set(Math.PI * 0.95, 0, 0.12);
    this.leftLowerArm.rotation.set(0, 0, 0);

    this.rightUpperArm.rotation.set(Math.PI * 0.95, 0, -0.12);
    this.rightLowerArm.rotation.set(0, 0, 0);
  }

  /**
   * WIDE Ball Signal: Both arms outstretched horizontally perpendicular to body (T-pose)
   */
  public signalWide() {
    this.activeSignal = 'WIDE';
    this.signalTimer = 0;

    this.torsoGroup.rotation.set(0, 0, 0);

    // Both arms horizontal
    this.leftUpperArm.rotation.set(0, 0, Math.PI * 0.48);
    this.leftLowerArm.rotation.set(0, 0, 0);

    this.rightUpperArm.rotation.set(0, 0, -Math.PI * 0.48);
    this.rightLowerArm.rotation.set(0, 0, 0);
  }

  /**
   * NO BALL Signal: One arm outstretched horizontally sideways
   */
  public signalNoBall() {
    this.activeSignal = 'NO_BALL';
    this.signalTimer = 0;

    this.torsoGroup.rotation.set(0, 0, 0);

    // Right arm horizontal at shoulder height
    this.rightUpperArm.rotation.set(0, 0, -Math.PI * 0.48);
    this.rightLowerArm.rotation.set(0, 0, 0);

    // Left arm on waist
    this.leftUpperArm.rotation.set(-0.3, 0, 0.35);
    this.leftLowerArm.rotation.set(-0.8, 0.4, 0);
  }

  /**
   * Smooth dynamic idle loop and signal motion updates
   */
  public updateAnimation(delta: number, time: number, isBallActive = false) {
    this.signalTimer += delta;

    if (this.activeSignal === 'IDLE') {
      if (isBallActive) {
        // Deep concentration crouch during bowler delivery stride
        this.torsoGroup.position.y = 0.04 + Math.sin(time * 2) * 0.005;
        this.torsoGroup.rotation.x = 0.18;
      } else {
        // Natural relaxed breathing & slight head surveying
        this.torsoGroup.position.y = 0.06 + Math.sin(time * 1.5) * 0.008;
        this.headGroup.rotation.y = Math.sin(time * 0.8) * 0.08;
      }
    } else if (this.activeSignal === 'FOUR') {
      // Sweep arm back and forth across body
      const sweep = Math.sin(time * 5);
      this.rightUpperArm.rotation.y = 0.3 + sweep * 0.55;
      this.rightUpperArm.rotation.z = -0.6 + sweep * 0.2;
    } else if (this.activeSignal === 'OUT') {
      // Subtle pulse on the raised out finger
      this.rightUpperArm.position.y = 0.45 + Math.sin(time * 4) * 0.015;
    } else if (this.activeSignal === 'SIX') {
      // Victorious dual-arm pulse
      const pulse = Math.sin(time * 3) * 0.015;
      this.leftUpperArm.position.y = 0.45 + pulse;
      this.rightUpperArm.position.y = 0.45 + pulse;
    }
  }

  /**
   * Switch between classic wide brim sun hat and modern umpire cap
   */
  public setHeadWear(type: 'HAT' | 'CAP') {
    this.headWearType = type;
    this.sunHatMesh.visible = type === 'HAT';
    this.capMesh.visible = type === 'CAP';
  }

  /**
   * Update uniform theme dynamically
   */
  public updateTheme(theme: UmpireTheme) {
    this.currentTheme = theme;
    const oldMap = this.shirtMat.map;
    const newTex = createUmpireShirtTexture(theme);
    this.shirtMat.map = newTex;
    this.shirtMat.needsUpdate = true;
    oldMap?.dispose();
    this.trouserMat.color.set(theme.trouserColor);
    this.hatMat.color.set(theme.hatColor);
    this.accentMat.color.set(theme.accentColor);
  }

  public dispose() {
    const disposedMats = new Set<THREE.Material>();
    const disposedGeos = new Set<THREE.BufferGeometry>();
    this.root.traverse((obj) => {
      const mesh = obj as THREE.Mesh;
      if (mesh.geometry && !disposedGeos.has(mesh.geometry)) {
        disposedGeos.add(mesh.geometry);
        mesh.geometry.dispose();
      }
      const mats = Array.isArray(mesh.material) ? mesh.material : mesh.material ? [mesh.material] : [];
      mats.forEach((m) => {
        if (!disposedMats.has(m)) {
          disposedMats.add(m);
          const std = m as THREE.MeshStandardMaterial;
          std.map?.dispose();
          m.dispose();
        }
      });
    });
  }
}
