// models/CricketPlayerRig.ts
import * as THREE from 'three';
import { JerseyTheme, createJerseyTexture, createBatWillowTexture, TEAM_PRESETS } from '../textures/cricketAssetTextures';

export type PlayerRole = 'BATSMAN' | 'BOWLER' | 'WICKETKEEPER' | 'FIELDER';
export type BatBrand = 'KOOKABURRA' | 'MRF' | 'GRAY_NICOLLS' | 'SG';

export class CricketPlayerRig {
  public root: THREE.Group;
  public role: PlayerRole;
  public isLHB: boolean;
  public playerName: string;
  public playerNumber: number | string;
  public batBrand: BatBrand;

  // Key Rig Joints
  public headGroup!: THREE.Group;
  public pelvisGroup!: THREE.Group;
  public torsoGroup!: THREE.Group;
  public torsoMesh!: THREE.Mesh;
  public leftUpperArm!: THREE.Group;
  public leftLowerArm!: THREE.Group;
  public rightUpperArm!: THREE.Group;
  public rightLowerArm!: THREE.Group;
  public leftLegGroup!: THREE.Group;
  public leftShin!: THREE.Group;
  public rightLegGroup!: THREE.Group;
  public rightShin!: THREE.Group;
  public helmetMesh!: THREE.Group;
  public capMesh!: THREE.Group;
  public batGroup?: THREE.Group;
  public dropShadowMesh!: THREE.Mesh;

  // Materials
  private jerseyMat!: THREE.MeshStandardMaterial;
  private trouserMat!: THREE.MeshStandardMaterial;
  private skinMat!: THREE.MeshStandardMaterial;
  private helmetMat!: THREE.MeshStandardMaterial;
  private padMat!: THREE.MeshStandardMaterial;
  private gloveMat!: THREE.MeshStandardMaterial;
  private collarMat!: THREE.MeshStandardMaterial;
  private currentTheme: JerseyTheme;

  public stridePhase = 0;
  private isRunning = false;
  private activeShotType: 'NONE' | 'DEFENCE' | 'DRIVE' | 'PULL' | 'SIX' | 'BOWLED' | 'CAUGHT' = 'NONE';
  private shotProgress = 0;

  constructor(
    theme: JerseyTheme = TEAM_PRESETS.IND,
    playerName = 'Kohli',
    playerNumber: number | string = 18,
    role: PlayerRole = 'BATSMAN',
    isLHB = false,
    batBrand: BatBrand = 'MRF'
  ) {
    this.root = new THREE.Group();
    this.role = role;
    this.isLHB = isLHB;
    this.playerName = playerName;
    this.playerNumber = playerNumber;
    this.batBrand = batBrand;
    this.currentTheme = theme;

    this.initMaterials(theme, playerName, playerNumber);
    this.buildSkeleton();

    if (this.role === 'BATSMAN') {
      this.attachBat();
      this.applyBattingStance();
    } else if (this.role === 'WICKETKEEPER') {
      this.applyKeeperCrouch();
    } else if (this.role === 'BOWLER') {
      this.applyBowlerStance();
    } else {
      this.applyFielderStance();
    }
  }

  private initMaterials(theme: JerseyTheme, name: string, num: string | number) {
    const jerseyTex = createJerseyTexture(theme, name, num);

    this.jerseyMat = new THREE.MeshStandardMaterial({
      map: jerseyTex,
      roughness: 0.78,
      metalness: 0.04,
    });

    this.trouserMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(theme.trouserColor || theme.primaryColor),
      roughness: 0.8,
      metalness: 0.03,
    });

    this.skinMat = new THREE.MeshStandardMaterial({
      color: 0xc68642, // Warm athletic sun-kissed skin tone
      roughness: 0.82,
      metalness: 0.02,
    });

    this.helmetMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(theme.helmetColor || theme.primaryColor),
      roughness: 0.35,
      metalness: 0.2,
    });

    this.padMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(theme.padColor || '#f8fafc'),
      roughness: 0.55,
      metalness: 0.02,
    });

    this.gloveMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.6,
      metalness: 0.05,
    });

    this.collarMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(theme.collarColor || theme.secondaryColor),
      roughness: 0.6,
    });
  }

  private buildSkeleton() {
    // 1. Pelvis / Hips
    this.pelvisGroup = new THREE.Group();
    this.pelvisGroup.position.y = 0.94;
    this.root.add(this.pelvisGroup);

    const pelvisMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.165, 0.18, 16), this.trouserMat);
    pelvisMesh.castShadow = true;
    this.pelvisGroup.add(pelvisMesh);

    // Physical 3D Elasticated Waistband
    const waistBand = new THREE.Mesh(new THREE.TorusGeometry(0.184, 0.018, 8, 24), this.collarMat);
    waistBand.rotation.x = Math.PI / 2;
    waistBand.position.y = 0.08;
    this.pelvisGroup.add(waistBand);

    // 2. Torso with Athletic V-Taper
    this.torsoGroup = new THREE.Group();
    this.torsoGroup.position.set(0, 0.09, 0);
    this.pelvisGroup.add(this.torsoGroup);

    // Main chest (capsule-like contoured cylinder)
    const chestGeo = new THREE.CylinderGeometry(0.24, 0.18, 0.50, 16);
    this.torsoMesh = new THREE.Mesh(chestGeo, this.jerseyMat);
    this.torsoMesh.position.y = 0.25;
    this.torsoMesh.castShadow = true;
    this.torsoMesh.receiveShadow = true;
    this.torsoGroup.add(this.torsoMesh);

    // 3D Ribbed Jersey Collar Ring
    const collarRing = new THREE.Mesh(new THREE.TorusGeometry(0.10, 0.022, 8, 24), this.collarMat);
    collarRing.rotation.x = Math.PI * 0.46;
    collarRing.position.set(0, 0.50, 0.02);
    this.torsoGroup.add(collarRing);

    // Deltoid Shoulder Caps
    const leftShoulder = new THREE.Mesh(new THREE.SphereGeometry(0.078, 12, 12), this.collarMat);
    leftShoulder.position.set(-0.25, 0.44, 0);
    this.torsoGroup.add(leftShoulder);

    const rightShoulder = new THREE.Mesh(new THREE.SphereGeometry(0.078, 12, 12), this.collarMat);
    rightShoulder.position.set(0.25, 0.44, 0);
    this.torsoGroup.add(rightShoulder);

    // Athletic Neck
    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.076, 0.11, 14), this.skinMat);
    neck.position.y = 0.54;
    this.torsoGroup.add(neck);

    // 3. Head & Facial Features
    this.headGroup = new THREE.Group();
    this.headGroup.position.set(0, 0.74, 0);
    this.torsoGroup.add(this.headGroup);

    const faceGeo = new THREE.SphereGeometry(0.165, 18, 18);
    const faceMesh = new THREE.Mesh(faceGeo, this.skinMat);
    faceMesh.castShadow = true;
    this.headGroup.add(faceMesh);

    // Nose bridge
    const nose = new THREE.Mesh(new THREE.ConeGeometry(0.022, 0.065, 8), this.skinMat);
    nose.position.set(0, 0, 0.168);
    nose.rotation.x = Math.PI * 0.45;
    this.headGroup.add(nose);

    // Sports Sunglasses / Eye line
    const glassMat = new THREE.MeshStandardMaterial({ color: 0x090d16, roughness: 0.1, metalness: 0.9 });
    const shades = new THREE.Mesh(new THREE.BoxGeometry(0.168, 0.034, 0.032), glassMat);
    shades.position.set(0, 0.045, 0.155);
    this.headGroup.add(shades);

    // Protective Masuri / Shrey Style Batting Helmet
    this.helmetMesh = new THREE.Group();
    const helmetDome = new THREE.Mesh(
      new THREE.SphereGeometry(0.19, 18, 18, 0, Math.PI * 2, 0, Math.PI * 0.76),
      this.helmetMat
    );
    helmetDome.position.set(0, 0.03, 0);
    this.helmetMesh.add(helmetDome);

    // Helmet Visor Peak
    const peak = new THREE.Mesh(new THREE.BoxGeometry(0.20, 0.025, 0.15), this.helmetMat);
    peak.position.set(0, 0.06, 0.17);
    peak.rotation.x = 0.14;
    this.helmetMesh.add(peak);

    // Molded Ear Protectors
    const earGuardGeo = new THREE.BoxGeometry(0.03, 0.12, 0.10);
    const leftEarGuard = new THREE.Mesh(earGuardGeo, this.helmetMat);
    leftEarGuard.position.set(-0.188, -0.04, 0);
    this.helmetMesh.add(leftEarGuard);

    const rightEarGuard = new THREE.Mesh(earGuardGeo, this.helmetMat);
    rightEarGuard.position.set(0.188, -0.04, 0);
    this.helmetMesh.add(rightEarGuard);

    // Titanium Grille Visor
    const grilleMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, metalness: 0.9, roughness: 0.15 });
    const topBar = new THREE.Mesh(new THREE.TorusGeometry(0.155, 0.012, 8, 16, Math.PI * 0.9), grilleMat);
    topBar.position.set(0, -0.04, 0.14);
    topBar.rotation.x = Math.PI * 0.12;
    this.helmetMesh.add(topBar);

    const bottomBar = new THREE.Mesh(new THREE.TorusGeometry(0.15, 0.01, 8, 16, Math.PI * 0.8), grilleMat);
    bottomBar.position.set(0, -0.09, 0.13);
    bottomBar.rotation.x = Math.PI * 0.18;
    this.helmetMesh.add(bottomBar);

    // Chin guard
    const chinGuard = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.03, 0.04), this.collarMat);
    chinGuard.position.set(0, -0.13, 0.14);
    this.helmetMesh.add(chinGuard);

    this.headGroup.add(this.helmetMesh);

    // Alternative Athletic Cap (for bowlers and fielders)
    this.capMesh = new THREE.Group();
    const capDome = new THREE.Mesh(
      new THREE.SphereGeometry(0.178, 16, 16, 0, Math.PI * 2, 0, Math.PI * 0.52),
      this.helmetMat
    );
    capDome.position.y = 0.04;
    this.capMesh.add(capDome);

    const capPeak = new THREE.Mesh(new THREE.BoxGeometry(0.20, 0.02, 0.16), this.helmetMat);
    capPeak.position.set(0, -0.015, 0.17);
    capPeak.rotation.x = 0.16;
    this.capMesh.add(capPeak);
    this.headGroup.add(this.capMesh);

    // Configure headgear visibility based on role
    if (this.role === 'BATSMAN' || this.role === 'WICKETKEEPER') {
      this.helmetMesh.visible = true;
      this.capMesh.visible = false;
    } else {
      this.helmetMesh.visible = false;
      this.capMesh.visible = true;
    }

    // 4. Arms (Upper Arm Capsule -> Elbow -> Lower Arm Capsule -> Hand / Glove)
    this.leftUpperArm = this.createArm(-0.25, 'LEFT');
    this.rightUpperArm = this.createArm(0.25, 'RIGHT');
    this.torsoGroup.add(this.leftUpperArm);
    this.torsoGroup.add(this.rightUpperArm);

    // 5. Legs (Hip -> Thigh Capsule -> Knee -> Shin / Batting Pad -> Spiked Shoes)
    this.leftLegGroup = this.createLeg(-0.14, 'LEFT');
    this.rightLegGroup = this.createLeg(0.14, 'RIGHT');
    this.root.add(this.leftLegGroup);
    this.root.add(this.rightLegGroup);

    // 6. Contact Drop Shadow
    const shadowGeo = new THREE.CircleGeometry(0.50, 24);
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
    upperArm.position.set(xOffset, 0.44, 0);

    // Upper arm raglan sleeve (Capsule)
    const upperArmGeo = new THREE.CapsuleGeometry(0.052, 0.18, 8, 16);
    const upperArmMesh = new THREE.Mesh(upperArmGeo, this.jerseyMat);
    upperArmMesh.position.y = -0.11;
    upperArmMesh.castShadow = true;
    upperArm.add(upperArmMesh);

    // Sleeve Cuff Trim
    const cuff = new THREE.Mesh(new THREE.TorusGeometry(0.056, 0.012, 8, 16), this.collarMat);
    cuff.rotation.x = Math.PI / 2;
    cuff.position.y = -0.17;
    upperArm.add(cuff);

    // Elbow joint & Forearm
    const lowerArm = new THREE.Group();
    lowerArm.position.set(0, -0.22, 0);
    upperArm.add(lowerArm);

    const lowerArmGeo = new THREE.CapsuleGeometry(0.045, 0.18, 8, 16);
    const lowerArmMesh = new THREE.Mesh(lowerArmGeo, this.skinMat);
    lowerArmMesh.position.y = -0.10;
    lowerArmMesh.castShadow = true;
    lowerArm.add(lowerArmMesh);

    // Hand & Batting Glove
    const hand = new THREE.Group();
    hand.position.set(0, -0.20, 0);
    lowerArm.add(hand);

    if (this.role === 'BATSMAN' || this.role === 'WICKETKEEPER') {
      // Modern sausage finger rolls batting / keeper glove
      const gloveBody = new THREE.Mesh(new THREE.BoxGeometry(0.076, 0.082, 0.056), this.gloveMat);
      gloveBody.castShadow = true;
      hand.add(gloveBody);

      // Padded finger protection rolls
      const fingerRolls = new THREE.Mesh(new THREE.CapsuleGeometry(0.014, 0.058, 4, 8), this.collarMat);
      fingerRolls.rotation.z = Math.PI / 2;
      fingerRolls.position.set(0, -0.01, 0.032);
      hand.add(fingerRolls);

      // Thumb Protector Roll
      const thumbRoll = new THREE.Mesh(new THREE.CapsuleGeometry(0.015, 0.038, 4, 8), this.collarMat);
      thumbRoll.position.set(side === 'LEFT' ? 0.04 : -0.04, 0, 0.012);
      thumbRoll.rotation.z = side === 'LEFT' ? -0.35 : 0.35;
      hand.add(thumbRoll);

      // Wrist sweatband
      const sweatband = new THREE.Mesh(new THREE.TorusGeometry(0.048, 0.014, 8, 16), this.collarMat);
      sweatband.rotation.x = Math.PI / 2;
      sweatband.position.y = 0.036;
      hand.add(sweatband);
    } else {
      // Natural athletic bare hand
      const palm = new THREE.Mesh(new THREE.BoxGeometry(0.056, 0.065, 0.026), this.skinMat);
      palm.castShadow = true;
      hand.add(palm);

      const fingers = new THREE.Mesh(new THREE.BoxGeometry(0.052, 0.036, 0.022), this.skinMat);
      fingers.position.set(0, -0.044, 0.003);
      hand.add(fingers);

      const thumb = new THREE.Mesh(new THREE.CapsuleGeometry(0.012, 0.032, 4, 8), this.skinMat);
      thumb.position.set(side === 'LEFT' ? 0.032 : -0.032, -0.01, 0.005);
      thumb.rotation.z = side === 'LEFT' ? -0.4 : 0.4;
      hand.add(thumb);
    }

    if (side === 'LEFT') {
      this.leftLowerArm = lowerArm;
    } else {
      this.rightLowerArm = lowerArm;
    }

    return upperArm;
  }

  private createLeg(xOffset: number, side: 'LEFT' | 'RIGHT'): THREE.Group {
    const legGroup = new THREE.Group();
    legGroup.position.set(xOffset, 0.94, 0);

    // Thigh Capsule (Cricket trousers)
    const thighGeo = new THREE.CapsuleGeometry(0.086, 0.38, 8, 16);
    const thigh = new THREE.Mesh(thighGeo, this.trouserMat);
    thigh.position.y = -0.23;
    thigh.castShadow = true;
    legGroup.add(thigh);

    // Knee joint & Shin Group
    const shinGroup = new THREE.Group();
    shinGroup.position.set(0, -0.44, 0);
    legGroup.add(shinGroup);

    const knee = new THREE.Mesh(new THREE.SphereGeometry(0.074, 12, 12), this.trouserMat);
    shinGroup.add(knee);

    // Shin & 3D Molded Batting Pads
    if (this.role === 'BATSMAN' || this.role === 'WICKETKEEPER') {
      const padGroup = new THREE.Group();
      padGroup.position.set(0, -0.22, 0.02);

      // Main padded shin wing
      const padWing = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.48, 0.16), this.padMat);
      padWing.castShadow = true;
      padGroup.add(padWing);

      // Top Hat (knee guard extension)
      const topHat = new THREE.Mesh(new THREE.BoxGeometry(0.20, 0.12, 0.12), this.padMat);
      topHat.position.set(0, 0.28, -0.01);
      padGroup.add(topHat);

      // 3 Horizontal Embossed Knee Rolls
      for (let i = -1; i <= 1; i++) {
        const roll = new THREE.Mesh(new THREE.CapsuleGeometry(0.018, 0.17, 4, 8), this.collarMat);
        roll.rotation.z = Math.PI / 2;
        roll.position.set(0, 0.12 + i * 0.045, 0.09);
        padGroup.add(roll);
      }

      // Fastening velcro straps behind calf
      const strapMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.8 });
      for (let s = 0; s < 2; s++) {
        const strap = new THREE.Mesh(new THREE.BoxGeometry(0.21, 0.03, 0.02), strapMat);
        strap.position.set(0, -0.06 - s * 0.16, -0.09);
        padGroup.add(strap);
      }

      shinGroup.add(padGroup);
    } else {
      // Normal trouser leg capsule
      const shinGeo = new THREE.CapsuleGeometry(0.076, 0.42, 8, 16);
      const shin = new THREE.Mesh(shinGeo, this.trouserMat);
      shin.position.y = -0.22;
      shin.castShadow = true;
      shinGroup.add(shin);
    }

    // Modern Spiked Cricket Cleat (Asics / New Balance Style)
    const shoeGroup = new THREE.Group();
    shoeGroup.position.set(0, -0.48, 0.04);

    // Shoe upper with neon accent
    const shoeUpper = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.09, 0.30), new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.4 }));
    shoeUpper.position.y = 0.045;
    shoeGroup.add(shoeUpper);

    // Sole & Spikes
    const soleMat = new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.6 });
    const sole = new THREE.Mesh(new THREE.BoxGeometry(0.156, 0.03, 0.31), soleMat);
    sole.position.y = 0.015;
    shoeGroup.add(sole);

    // Spike studs on sole
    const spikeMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.8, roughness: 0.2 });
    for (let sx = -0.04; sx <= 0.04; sx += 0.08) {
      for (let sz = -0.08; sz <= 0.08; sz += 0.08) {
        const spike = new THREE.Mesh(new THREE.ConeGeometry(0.008, 0.018, 6), spikeMat);
        spike.rotation.x = Math.PI;
        spike.position.set(sx, 0, sz);
        shoeGroup.add(spike);
      }
    }

    shinGroup.add(shoeGroup);

    if (side === 'LEFT') {
      this.leftShin = shinGroup;
    } else {
      this.rightShin = shinGroup;
    }

    return legGroup;
  }

  public attachBat() {
    if (this.batGroup) {
      this.torsoGroup.remove(this.batGroup);
    }

    const bat = new THREE.Group();

    // Curved Willow Blade with Spine & Authentic Edge Profile
    const bladeGeo = new THREE.BoxGeometry(0.138, 0.74, 0.058);
    const batTex = createBatWillowTexture(this.batBrand);
    const bladeMat = new THREE.MeshStandardMaterial({ map: batTex, roughness: 0.65 });
    const blade = new THREE.Mesh(bladeGeo, bladeMat);
    blade.position.y = -0.37;
    blade.castShadow = true;
    bat.add(blade);

    // Rubber Grip Handle with Chevrons
    const handleGeo = new THREE.CylinderGeometry(0.022, 0.022, 0.32, 14);
    const handleMat = new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.9 });
    const handle = new THREE.Mesh(handleGeo, handleMat);
    handle.position.y = 0.16;
    bat.add(handle);

    // Rubber handle top grip cap
    const topCap = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.02, 12), this.collarMat);
    topCap.position.y = 0.31;
    bat.add(topCap);

    // Attach to Torso with precise alignment where hands grip the handle
    bat.position.set(this.isLHB ? 0.04 : -0.04, -0.02, 0.28);
    bat.rotation.set(0.55, this.isLHB ? -0.22 : 0.22, this.isLHB ? -0.12 : 0.12);
    this.batGroup = bat;
    this.torsoGroup.add(bat);
  }

  // -------------------------------------------------------------
  // Stances & Kinematics
  // -------------------------------------------------------------

  public applyBattingStance() {
    this.activeShotType = 'NONE';
    const mirror = this.isLHB ? -1 : 1;

    // Torso side-on to bowler with balanced athletic posture
    this.pelvisGroup.position.set(0, 0.92, 0);
    this.torsoGroup.rotation.set(0.08, mirror * 1.35, 0);
    this.torsoGroup.position.set(0, 0.09, 0);

    // Head turned looking down pitch towards bowler
    this.headGroup.rotation.set(0.08, -mirror * 1.30, 0);

    // Natural two-handed bat grip: top hand and bottom hand meet on the handle
    this.leftUpperArm.rotation.set(-0.62, mirror * -0.28, mirror * 0.38);
    this.leftLowerArm.rotation.set(-0.82, mirror * 0.22, 0);
    this.rightUpperArm.rotation.set(-0.48, mirror * 0.28, mirror * -0.32);
    this.rightLowerArm.rotation.set(-0.76, mirror * -0.18, 0);

    if (this.batGroup) {
      this.batGroup.position.set(mirror * -0.04, -0.02, 0.28);
      this.batGroup.rotation.set(0.55, mirror * 0.22, mirror * 0.12);
    }

    // Knees athletic flex ready to pounce
    this.leftLegGroup.rotation.set(0.14, 0, 0);
    this.leftShin.rotation.set(0.20, 0, 0);
    this.rightLegGroup.rotation.set(0.16, 0, 0);
    this.rightShin.rotation.set(0.22, 0, 0);
  }

  public applyKeeperCrouch() {
    this.activeShotType = 'NONE';
    this.pelvisGroup.position.set(0, 0.65, 0);
    this.torsoGroup.position.set(0, 0.04, 0);
    this.torsoGroup.rotation.set(0.65, 0, 0);
    this.headGroup.rotation.set(-0.55, 0, 0); // Head up tracking delivery

    this.leftLegGroup.rotation.set(-0.95, 0, 0.15);
    this.leftShin.rotation.set(1.4, 0, 0);
    this.rightLegGroup.rotation.set(-0.95, 0, -0.15);
    this.rightShin.rotation.set(1.4, 0, 0);

    this.leftUpperArm.rotation.set(-1.15, 0, 0.3);
    this.leftLowerArm.rotation.set(-0.4, 0, 0);

    this.rightUpperArm.rotation.set(-1.15, 0, -0.3);
    this.rightLowerArm.rotation.set(-0.4, 0, 0);
  }

  public applyBowlerReadyStance() {
    this.activeShotType = 'NONE';
    this.pelvisGroup.position.set(0, 0.94, 0);
    this.torsoGroup.position.set(0, 0.10, 0);
    this.torsoGroup.rotation.set(0.06, 0, 0);
    this.headGroup.rotation.set(-0.06, 0, 0);

    // Natural standing legs with slight athletic flex
    this.leftLegGroup.rotation.set(0.05, 0, 0);
    this.leftShin.rotation.set(0.08, 0, 0);
    this.rightLegGroup.rotation.set(0.05, 0, 0);
    this.rightShin.rotation.set(0.08, 0, 0);

    // Hands resting holding ball at chest level
    this.leftUpperArm.rotation.set(-0.35, 0.20, 0.25);
    this.leftLowerArm.rotation.set(-0.85, 0, 0);
    this.rightUpperArm.rotation.set(-0.35, -0.20, -0.25);
    this.rightLowerArm.rotation.set(-0.85, 0, 0);
  }

  public applyBowlerStance() {
    this.applyBowlerReadyStance();
  }

  public applyFielderStance() {
    this.activeShotType = 'NONE';
    this.pelvisGroup.position.set(0, 0.88, 0);
    this.torsoGroup.position.set(0, 0.05, 0);
    this.torsoGroup.rotation.set(0.30, 0, 0);
    this.headGroup.rotation.set(-0.25, 0, 0);

    this.leftLegGroup.rotation.set(0.20, 0, 0);
    this.leftShin.rotation.set(0.25, 0, 0);
    this.rightLegGroup.rotation.set(0.20, 0, 0);
    this.rightShin.rotation.set(0.25, 0, 0);

    this.leftUpperArm.rotation.set(-0.45, 0, 0.2);
    this.leftLowerArm.rotation.set(-0.45, 0, 0);

    this.rightUpperArm.rotation.set(-0.45, 0, -0.2);
    this.rightLowerArm.rotation.set(-0.45, 0, 0);
  }

  // -------------------------------------------------------------
  // Full Dynamic Shot Kinematics & Swing Execution
  // -------------------------------------------------------------

  public triggerShot(shotType: 'DEFENCE' | 'DRIVE' | 'PULL' | 'SIX' | 'BOWLED' | 'CAUGHT') {
    this.activeShotType = shotType;
    this.shotProgress = 0;
  }

  /**
   * Executes authentic multi-phase cricket shot with full downswing, contact, and high follow-through
   */
  public animateBattingShot(
    shotType: 'SIX' | 'DRIVE' | 'PULL' | 'DEFENCE' | 'BOWLED' | 'CAUGHT',
    progress: number,
    isLHB: boolean
  ) {
    this.activeShotType = shotType;
    this.shotProgress = progress;
    const mirror = isLHB ? -1 : 1;

    if (shotType === 'SIX') {
      // -------------------------------------------------------
      // MAXIMUM SIX: Full Power Swing & Towering Follow-Through
      // -------------------------------------------------------
      if (progress < 0.28) {
        // Phase 1: High backlift & trigger step forward
        const p = progress / 0.28;
        this.pelvisGroup.position.y = 0.92 - p * 0.04;
        this.torsoGroup.rotation.set(0.08 + p * 0.08, mirror * (1.35 + p * 0.15), 0);
        this.headGroup.rotation.set(0.08, -mirror * (1.30 + p * 0.10), 0);

        // Arms lift bat high behind back shoulder
        this.leftUpperArm.rotation.set(-0.62 - p * 0.65, mirror * (-0.28 + p * 0.15), mirror * (0.38 - p * 0.18));
        this.leftLowerArm.rotation.set(-0.82 - p * 0.40, mirror * 0.20, 0);
        this.rightUpperArm.rotation.set(-0.48 - p * 0.75, mirror * (0.28 - p * 0.15), mirror * (-0.32 + p * 0.15));
        this.rightLowerArm.rotation.set(-0.76 - p * 0.45, mirror * -0.20, 0);

        if (this.batGroup) {
          this.batGroup.position.set(mirror * (-0.04 - p * 0.05), -0.02 + p * 0.28, 0.28 + p * 0.06);
          this.batGroup.rotation.set(0.55 + p * 0.95, mirror * (0.22 + p * 0.20), mirror * (0.12 + p * 0.25));
        }

        // Front foot strides forward
        this.leftLegGroup.rotation.set(0.14 - p * 0.38, 0, 0);
        this.leftShin.rotation.set(0.20 + p * 0.42, 0, 0);
      } else if (progress < 0.54) {
        // Phase 2: Explosive hip uncoiling, power downswing through the ball
        const p = (progress - 0.28) / 0.26;
        this.pelvisGroup.position.y = 0.88 + Math.sin(p * Math.PI) * 0.04;
        this.torsoGroup.rotation.set(0.16 - p * 0.36, mirror * (1.50 - p * 1.65), 0); // hips open up
        this.headGroup.rotation.set(0.08 - p * 0.20, mirror * (-1.40 + p * 1.50), 0);

        // Arms swing through the contact plane
        this.leftUpperArm.rotation.set(-1.27 - p * 0.85, mirror * (-0.13 + p * 0.35), mirror * (0.20 - p * 0.45));
        this.leftLowerArm.rotation.set(-1.22 + p * 0.70, 0, 0);
        this.rightUpperArm.rotation.set(-1.23 - p * 0.85, mirror * (0.13 - p * 0.35), mirror * (-0.17 + p * 0.45));
        this.rightLowerArm.rotation.set(-1.21 + p * 0.70, 0, 0);

        if (this.batGroup) {
          this.batGroup.position.set(mirror * (-0.09 + p * 0.13), 0.26 - p * 0.28, 0.34 + p * 0.08);
          this.batGroup.rotation.set(1.50 - p * 2.45, mirror * (0.42 - p * 0.75), mirror * (0.37 - p * 0.65));
        }

        // Solid front knee plant
        this.leftLegGroup.rotation.set(-0.24 - p * 0.20, 0, 0);
        this.leftShin.rotation.set(0.62 + p * 0.15, 0, 0);
        this.rightLegGroup.rotation.set(0.16 + p * 0.15, 0, 0);
      } else if (progress < 0.82) {
        // Phase 3: HIGH GLORIOUS FOLLOW-THROUGH: Arms extended high, bat wrapped over shoulder!
        const p = (progress - 0.54) / 0.28;
        this.torsoGroup.rotation.set(-0.20 - p * 0.10, mirror * (-0.15 - p * 0.25), 0); // leaning back into shot
        this.headGroup.rotation.set(-p * 0.65, mirror * 0.25, 0); // eyes following ball high into the sky!

        // Arms reach high into the sky in full follow-through extension
        this.leftUpperArm.rotation.set(-2.12 - p * 0.48, mirror * 0.22, mirror * -0.25);
        this.leftLowerArm.rotation.set(-0.52 - p * 0.35, 0, 0);
        this.rightUpperArm.rotation.set(-2.08 - p * 0.48, mirror * -0.22, mirror * 0.25);
        this.rightLowerArm.rotation.set(-0.51 - p * 0.35, 0, 0);

        if (this.batGroup) {
          this.batGroup.position.set(mirror * (0.04 + p * 0.08), -0.02 + p * 0.52, 0.42 - p * 0.18);
          this.batGroup.rotation.set(-0.95 - p * 1.15, mirror * (-0.33 - p * 0.30), mirror * (-0.28 + p * 0.85));
        }
      } else {
        // Phase 4: Holding the regal follow-through pose as the maximum clears the stands!
        this.torsoGroup.rotation.set(-0.30, mirror * -0.40, 0);
        this.headGroup.rotation.set(-0.65, mirror * 0.25, 0);

        this.leftUpperArm.rotation.set(-2.60, mirror * 0.22, mirror * -0.25);
        this.leftLowerArm.rotation.set(-0.87, 0, 0);
        this.rightUpperArm.rotation.set(-2.56, mirror * -0.22, mirror * 0.25);
        this.rightLowerArm.rotation.set(-0.86, 0, 0);

        if (this.batGroup) {
          this.batGroup.position.set(mirror * 0.12, 0.50, 0.24);
          this.batGroup.rotation.set(-2.10, mirror * -0.63, mirror * 0.57);
        }
      }
    } else if (shotType === 'DRIVE') {
      // -------------------------------------------------------
      // TEXTBOOK COVER DRIVE: Deep front knee bend & High Elbow
      // -------------------------------------------------------
      if (progress < 0.28) {
        const p = progress / 0.28;
        this.torsoGroup.rotation.set(0.08, mirror * (1.35 + p * 0.10), 0);
        this.leftUpperArm.rotation.set(-0.62 - p * 0.45, mirror * -0.28, mirror * 0.38);
        this.rightUpperArm.rotation.set(-0.48 - p * 0.55, mirror * 0.28, mirror * -0.32);
        if (this.batGroup) {
          this.batGroup.position.set(mirror * -0.04, -0.02 + p * 0.20, 0.28);
          this.batGroup.rotation.set(0.55 + p * 0.65, mirror * 0.35, mirror * 0.20);
        }
      } else if (progress < 0.58) {
        const p = (progress - 0.28) / 0.30;
        this.torsoGroup.rotation.set(0.12 + p * 0.25, mirror * (1.45 - p * 0.45), 0);
        this.leftLegGroup.rotation.x = -p * 0.68;
        this.leftShin.rotation.x = p * 0.88;
        this.leftUpperArm.rotation.set(-1.07 - p * 0.65, mirror * -0.20, mirror * 0.45); // high leading elbow
        this.rightUpperArm.rotation.set(-1.03 - p * 0.55, mirror * 0.20, mirror * -0.25);
        if (this.batGroup) {
          this.batGroup.position.set(mirror * (-0.04 + p * 0.06), 0.18 - p * 0.25, 0.28 + p * 0.12);
          this.batGroup.rotation.set(1.20 - p * 2.35, mirror * (0.35 + p * 0.20), mirror * 0.25);
        }
      } else {
        // Hold textbook high-elbow cover drive pose
        this.torsoGroup.rotation.set(0.37, mirror * 1.00, 0);
        this.headGroup.rotation.set(-0.15, mirror * -0.45, 0);
        this.leftUpperArm.rotation.set(-1.72, mirror * -0.20, mirror * 0.45);
        this.rightUpperArm.rotation.set(-1.58, mirror * 0.20, mirror * -0.25);
        if (this.batGroup) {
          this.batGroup.position.set(mirror * 0.05, 0.18, 0.42);
          this.batGroup.rotation.set(-1.15, mirror * 0.55, mirror * 0.32);
        }
      }
    } else if (shotType === 'PULL') {
      // -------------------------------------------------------
      // POWERFUL PULL SHOT: Back-foot swivel & horizontal sweep
      // -------------------------------------------------------
      if (progress < 0.32) {
        const p = progress / 0.32;
        this.rightLegGroup.rotation.x = -p * 0.38;
        this.torsoGroup.rotation.set(0.08, mirror * (1.35 + p * 0.20), 0);
        this.leftUpperArm.rotation.set(-0.62 - p * 0.50, 0, 0);
        this.rightUpperArm.rotation.set(-0.48 - p * 0.60, 0, 0);
      } else {
        const p = (progress - 0.32) / 0.68;
        this.torsoGroup.rotation.set(0.12, mirror * (1.55 - p * 2.30), 0); // full swivel
        this.leftUpperArm.rotation.set(-1.12 - p * 0.40, mirror * 0.40, 0);
        this.rightUpperArm.rotation.set(-1.08 - p * 0.40, mirror * -0.40, 0);
        if (this.batGroup) {
          this.batGroup.position.set(mirror * (0.04 + p * 0.18), 0.12, 0.34);
          this.batGroup.rotation.set(0.15, 0, mirror * (1.20 + p * 0.60));
        }
      }
    } else if (shotType === 'CAUGHT') {
      // -------------------------------------------------------
      // AERIAL SKIER / CAUGHT: Slog in the air, then disbelief
      // -------------------------------------------------------
      if (progress < 0.55) {
        // High mistimed swipe
        const p = progress / 0.55;
        this.torsoGroup.rotation.set(0.10 - p * 0.25, mirror * (1.35 - p * 1.20), 0);
        this.leftUpperArm.rotation.set(-0.62 - p * 1.50, 0, 0);
        this.rightUpperArm.rotation.set(-0.48 - p * 1.50, 0, 0);
        if (this.batGroup) {
          this.batGroup.position.set(mirror * 0.05, 0.20, 0.35);
          this.batGroup.rotation.set(1.20 - p * 2.20, mirror * -0.30, 0);
        }
      } else if (progress < 0.80) {
        // Freezes in follow-through watching ball high in air
        this.headGroup.rotation.set(-0.65, mirror * 0.30, 0);
      } else {
        // Batter lowers head and slumps in disbelief
        const p = (progress - 0.80) / 0.20;
        this.headGroup.rotation.set(p * 0.50, 0, 0);
        this.torsoGroup.rotation.set(p * 0.25, mirror * 0.90, 0);
        this.leftUpperArm.rotation.set(-0.35, 0, 0);
        this.rightUpperArm.rotation.set(-0.35, 0, 0);
        if (this.batGroup) {
          this.batGroup.position.set(mirror * -0.06, -0.15, 0.22);
          this.batGroup.rotation.set(-0.35, 0, 0);
        }
      }
    } else if (shotType === 'BOWLED') {
      // -------------------------------------------------------
      // BOWLED DISMISSAL: Slumped shoulders, head drop & disbelief
      // -------------------------------------------------------
      const p = Math.min(1, progress * 1.5);
      this.headGroup.rotation.set(p * 0.45, mirror * -0.35, 0);
      this.torsoGroup.rotation.set(p * 0.25, mirror * 0.90, 0);
      this.leftUpperArm.rotation.set(-0.30, 0, 0);
      this.rightUpperArm.rotation.set(-0.30, 0, 0);
      if (this.batGroup) {
        this.batGroup.position.set(mirror * -0.06, -0.15, 0.22);
        this.batGroup.rotation.set(-0.35, 0, 0);
      }
    } else {
      // Forward Defense
      const p = Math.min(1, progress * 2.0);
      this.leftLegGroup.rotation.x = -p * 0.48;
      this.leftShin.rotation.x = p * 0.58;
      this.torsoGroup.rotation.set(p * 0.28, mirror * 1.15, 0);
      this.leftUpperArm.rotation.set(-0.85, 0, 0.2);
      this.rightUpperArm.rotation.set(-0.75, 0, -0.2);
      if (this.batGroup) {
        this.batGroup.position.set(mirror * -0.04, -0.05, 0.38);
        this.batGroup.rotation.set(-0.25, 0, 0);
      }
    }
  }

  // -------------------------------------------------------------
  // Bowler Kinematics: Fast vs Spin Run-ups, Delivery & Follow-Through
  // -------------------------------------------------------------

  public animateBowlerRunup(
    progress: number,
    style: 'FAST' | 'SPIN' = 'FAST',
    isLeftBowl = false,
    dt = 0.016
  ) {
    if (style === 'FAST') {
      // FAST BOWLER: 22m athletic explosive sprint, high knees, bounding leap
      this.stridePhase += dt * 16.5;
      const stride = Math.sin(this.stridePhase);

      // High knee drive and leg kick
      this.leftLegGroup.rotation.x = stride * 1.10;
      this.leftShin.rotation.x = Math.max(0, -stride * 1.30);
      this.rightLegGroup.rotation.x = -stride * 1.10;
      this.rightShin.rotation.x = Math.max(0, stride * 1.30);

      // Athletic sprint arms pumping rhythmically
      this.leftUpperArm.rotation.x = -stride * 1.20;
      this.leftLowerArm.rotation.x = -0.95;
      this.rightUpperArm.rotation.x = stride * 1.20;
      this.rightLowerArm.rotation.x = -0.95;

      // Aggressive forward lean into the approach
      this.torsoGroup.rotation.x = 0.30 + Math.sin(this.stridePhase * 2) * 0.05;
      this.headGroup.rotation.x = -0.18; // eyes locked on the striker's stumps

      // Final bound / leap at the crease (progress > 0.85)
      if (progress > 0.85) {
        const leapProgress = (progress - 0.85) / 0.15;
        this.pelvisGroup.position.y = 0.94 + Math.sin(leapProgress * Math.PI) * 0.16;
        this.leftLegGroup.rotation.x = THREE.MathUtils.lerp(stride * 1.10, 0.75, leapProgress); // front knee up
      } else {
        this.pelvisGroup.position.y = 0.94 + Math.abs(stride) * 0.09;
      }
    } else {
      // SPIN BOWLER: 5-to-6 pace measured, rhythmic approach, rolling seam near chest
      this.stridePhase += dt * 8.5;
      const walk = Math.sin(this.stridePhase);

      // Controlled easy strides
      this.leftLegGroup.rotation.x = walk * 0.45;
      this.leftShin.rotation.x = Math.max(0, -walk * 0.55);
      this.rightLegGroup.rotation.x = -walk * 0.45;
      this.rightShin.rotation.x = Math.max(0, walk * 0.55);

      // Both hands held together near chest rolling the seam of the ball
      this.leftUpperArm.rotation.set(-0.35 + walk * 0.15, 0.20, 0.30);
      this.leftLowerArm.rotation.set(-0.85, 0, 0);
      this.rightUpperArm.rotation.set(-0.35 - walk * 0.15, -0.20, -0.30);
      this.rightLowerArm.rotation.set(-0.85, 0, 0);

      this.pelvisGroup.position.y = 0.94 + Math.abs(walk) * 0.03;
      this.torsoGroup.rotation.set(0.08, isLeftBowl ? -0.15 : 0.15, 0);
      this.headGroup.rotation.set(-0.06, 0, 0);
    }
  }

  public animateBowlerDelivery(
    wmProgress: number,
    style: 'FAST' | 'SPIN' = 'FAST',
    isLeftBowl = false
  ) {
    if (style === 'FAST') {
      // FAST BOWLER: Violent gathered leap & 360-degree vertical overarm windmill
      this.leftLegGroup.rotation.x = THREE.MathUtils.lerp(0.85, -0.75, wmProgress);
      this.leftShin.rotation.x = THREE.MathUtils.lerp(0.20, 0.85, wmProgress);
      this.rightLegGroup.rotation.x = THREE.MathUtils.lerp(-0.65, 0.45, wmProgress);
      this.pelvisGroup.position.y = 0.94 - wmProgress * 0.06;
      this.torsoGroup.rotation.x = 0.20 + wmProgress * 0.38; // violent lunge forward

      const armAngle = -Math.PI * 0.25 - wmProgress * Math.PI * 1.95;
      if (isLeftBowl) {
        this.leftUpperArm.rotation.x = armAngle;
        this.rightUpperArm.rotation.x = 0.45 - wmProgress * 1.40; // front arm pulls down hard
      } else {
        this.rightUpperArm.rotation.x = armAngle;
        this.leftUpperArm.rotation.x = 0.45 - wmProgress * 1.40;
      }
    } else {
      // SPIN BOWLER: Pivot on back foot, chest side-on, sharp wrist snap & high loop
      this.leftLegGroup.rotation.x = THREE.MathUtils.lerp(0.40, -0.35, wmProgress);
      this.rightLegGroup.rotation.x = THREE.MathUtils.lerp(-0.30, 0.30, wmProgress);
      this.pelvisGroup.position.y = 0.94;
      this.torsoGroup.rotation.set(0.10 + wmProgress * 0.16, isLeftBowl ? -0.55 : 0.55, 0);

      const spinArmAngle = -Math.PI * 0.40 - wmProgress * Math.PI * 1.65;
      if (isLeftBowl) {
        this.leftUpperArm.rotation.x = spinArmAngle;
        this.leftLowerArm.rotation.y = wmProgress * 1.10; // pronounced wrist snap
        this.rightUpperArm.rotation.x = 0.25 - wmProgress * 0.70;
      } else {
        this.rightUpperArm.rotation.x = spinArmAngle;
        this.rightLowerArm.rotation.y = -wmProgress * 1.10; // pronounced wrist snap
        this.leftUpperArm.rotation.x = 0.25 - wmProgress * 0.70;
      }
    }
  }

  public animateBowlerFollowThrough(
    ftProgress: number,
    style: 'FAST' | 'SPIN' = 'FAST',
    isLeftBowl = false
  ) {
    const p = Math.min(1, Math.max(0, ftProgress));
    if (style === 'FAST') {
      // Deceleration strides across bowling crease, arm wrapping across opposite hip
      this.torsoGroup.rotation.set(0.35 - p * 0.15, isLeftBowl ? 0.25 * (1 - p) : -0.25 * (1 - p), 0);
      this.headGroup.rotation.set(-0.15, 0, 0); // head up tracking delivery

      const stride = Math.sin(p * Math.PI * 2.5);
      this.leftLegGroup.rotation.x = stride * 0.60 * (1 - p);
      this.rightLegGroup.rotation.x = -stride * 0.60 * (1 - p);

      if (isLeftBowl) {
        this.leftUpperArm.rotation.set(-0.40 - (1 - p) * 0.80, 0.30, 0.40);
        this.rightUpperArm.rotation.set(-0.30, 0, -0.20);
      } else {
        this.rightUpperArm.rotation.set(-0.40 - (1 - p) * 0.80, -0.30, -0.40);
        this.leftUpperArm.rotation.set(-0.30, 0, 0.20);
      }
    } else {
      // Balanced 1-step landing, hands up ready for caught & bowled
      this.torsoGroup.rotation.set(0.18 - p * 0.08, 0, 0);
      this.headGroup.rotation.set(-0.10, 0, 0);
      this.pelvisGroup.position.y = 0.94;

      this.leftLegGroup.rotation.x = THREE.MathUtils.lerp(-0.35, 0.15, p);
      this.rightLegGroup.rotation.x = THREE.MathUtils.lerp(0.30, 0.15, p);

      // Hands brought up in front of chest in athletic fielding position
      this.leftUpperArm.rotation.set(-0.50, 0.20, 0.25);
      this.leftLowerArm.rotation.set(-0.70, 0, 0);
      this.rightUpperArm.rotation.set(-0.50, -0.20, -0.25);
      this.rightLowerArm.rotation.set(-0.70, 0, 0);
    }
  }

  // -------------------------------------------------------------
  // Fielder & Wicketkeeper Catch Animations
  // -------------------------------------------------------------

  public animateFielderCatch(catchProgress: number) {
    if (catchProgress < 0.65) {
      // Phase 1: Running & tracking the flight of the aerial ball
      this.stridePhase += 0.25;
      const r = Math.sin(this.stridePhase);
      this.leftLegGroup.rotation.x = r * 0.90;
      this.rightLegGroup.rotation.x = -r * 0.90;
      this.leftUpperArm.rotation.x = -r * 0.95;
      this.rightUpperArm.rotation.x = r * 0.95;
      this.torsoGroup.rotation.x = 0.24;
      this.headGroup.rotation.x = -0.65; // head tilted up looking into stadium floodlights!
    } else if (catchProgress < 0.92) {
      // Phase 2: Settle under drop zone, knees flex, both hands raised high with cupped palms!
      this.pelvisGroup.position.y = 0.88;
      this.torsoGroup.rotation.set(-0.10, 0, 0);
      this.headGroup.rotation.set(-0.70, 0, 0); // locked on ball descending into palms

      this.leftLegGroup.rotation.set(0.25, 0, 0);
      this.leftShin.rotation.set(0.30, 0, 0);
      this.rightLegGroup.rotation.set(0.25, 0, 0);
      this.rightShin.rotation.set(0.30, 0, 0);

      // Two hands raised high with cupped fingers at 1.85m height
      this.leftUpperArm.rotation.set(-2.35, 0.20, 0.30);
      this.leftLowerArm.rotation.set(-0.65, 0, 0);
      this.rightUpperArm.rotation.set(-2.35, -0.20, -0.30);
      this.rightLowerArm.rotation.set(-0.65, 0, 0);
    } else {
      // Phase 3: CLEAN CATCH TAKEN! Triumphant fist pump with ball held aloft in celebration!
      this.pelvisGroup.position.y = 0.96;
      this.torsoGroup.rotation.set(-0.15, 0, 0);
      this.headGroup.rotation.set(0, 0, 0);

      // Right arm raised high holding ball aloft
      this.rightUpperArm.rotation.set(Math.PI * 0.95, 0, -0.15);
      this.rightLowerArm.rotation.set(0, 0, 0);

      // Left arm on waist celebrating
      this.leftUpperArm.rotation.set(-0.40, 0, 0.40);
      this.leftLowerArm.rotation.set(-0.80, 0, 0);
    }
  }

  public animateKeeperCatch(progress: number, isEdgeLeft = false) {
    const p = Math.min(1, progress * 1.4);
    this.pelvisGroup.position.set(isEdgeLeft ? -0.4 * p : 0.4 * p, 0.72 + p * 0.15, 0);
    this.torsoGroup.rotation.set(0.35, isEdgeLeft ? -0.35 * p : 0.35 * p, 0);
    this.headGroup.rotation.set(-0.25, isEdgeLeft ? -0.3 * p : 0.3 * p, 0);

    // Both webbing gloves reach to snare the edge
    const reachSide = isEdgeLeft ? -0.5 : 0.5;
    this.leftUpperArm.rotation.set(-1.6, 0.2, reachSide);
    this.rightUpperArm.rotation.set(-1.6, -0.2, reachSide);
  }

  // -------------------------------------------------------------
  // Idle Animation & General Loops
  // -------------------------------------------------------------

  /**
   * 9 Authentic Batting Stances looking down the pitch at the bowler/wickets
   */
  public applyStanceVariant(stance: string, time: number) {
    this.activeShotType = 'NONE';
    const mirror = this.isLHB ? -1 : 1;
    const tap = Math.max(0, Math.sin(time * 5.6));

    let crouchY = 0.92;
    let torsoLean = 0.1;
    let torsoYaw = 1.35;
    let backlift = 0;
    let kneeBend = 0.16;
    let tapAmp = 0.04;

    if (stance === 'Tall Upright') {
      crouchY = 0.96;
      torsoLean = 0.03;
      kneeBend = 0.08;
      tapAmp = 0.03;
    } else if (stance === 'Deep Crouch') {
      crouchY = 0.81;
      torsoLean = 0.22;
      kneeBend = 0.36;
      tapAmp = 0.025;
    } else if (stance === 'Open-Chest Power') {
      crouchY = 0.91;
      torsoYaw = 1.02;
      torsoLean = 0.08;
      backlift = 0.16;
      tapAmp = 0.045;
    } else if (stance === 'High-Backlift Aggressive') {
      crouchY = 0.92;
      backlift = 0.38;
      tapAmp = 0.055;
    } else if (stance === 'Wide-Base Anchor') {
      crouchY = 0.87;
      kneeBend = 0.25;
      torsoLean = 0.14;
      tapAmp = 0.02;
    } else if (stance === 'Closed-Off Technical') {
      torsoYaw = 1.48;
      torsoLean = 0.09;
    } else if (stance === 'Trigger-Step Shuffle') {
      crouchY = 0.9 + Math.sin(time * 3.1) * 0.014;
      backlift = 0.12;
      tapAmp = 0.05;
    } else if (stance === 'Unorthodox Front-On') {
      torsoYaw = 0.78;
      torsoLean = 0.06;
      backlift = 0.24;
      tapAmp = 0.05;
    }

    const tapLift = tap * tapAmp;
    this.pelvisGroup.position.set(0, crouchY, 0);
    this.torsoGroup.position.set(0, 0.09 + Math.sin(time * 2.8) * 0.006, 0);
    this.torsoGroup.rotation.set(torsoLean, mirror * torsoYaw, 0);
    // Head eyes locked straight down the 22 yards towards bowler (+Z)
    this.headGroup.rotation.set(0.06 - torsoLean * 0.3, -mirror * (torsoYaw - 0.04), 0);

    this.leftUpperArm.rotation.set(-0.62 - backlift - tapLift * 0.6, mirror * -0.28, mirror * 0.38);
    this.leftLowerArm.rotation.set(-0.82 - backlift * 0.35, mirror * 0.22, 0);
    this.rightUpperArm.rotation.set(-0.48 - backlift - tapLift * 0.6, mirror * 0.28, mirror * -0.32);
    this.rightLowerArm.rotation.set(-0.76 - backlift * 0.35, mirror * -0.18, 0);

    if (this.batGroup) {
      this.batGroup.position.set(mirror * -0.04, -0.02 + tapLift + backlift * 0.22, 0.28 + backlift * 0.06);
      this.batGroup.rotation.set(0.55 + backlift * 0.9 + tapLift * 0.4, mirror * 0.22, mirror * 0.12);
    }

    this.leftLegGroup.rotation.set(-kneeBend * 0.5, 0, mirror * 0.06);
    this.leftShin.rotation.set(kneeBend * 1.1, 0, 0);
    this.rightLegGroup.rotation.set(-kneeBend * 0.5, 0, mirror * -0.06);
    this.rightShin.rotation.set(kneeBend * 1.1, 0, 0);
  }

  /**
   * Fielder sprinting to intercept the ball and throwing cleanly back to keeper
   */
  public animateFielderSprintAndThrow(phase: 'CHASE' | 'PICKUP' | 'THROW', progress: number, clock: number) {
    if (phase === 'CHASE') {
      const stride = Math.sin(clock * 14);
      this.pelvisGroup.position.y = 0.91 + Math.abs(stride) * 0.06;
      this.torsoGroup.rotation.set(0.28, 0, 0);
      this.headGroup.rotation.set(-0.18, 0, 0);
      this.leftLegGroup.rotation.x = stride * 0.92;
      this.leftShin.rotation.x = Math.max(0, -stride * 1.05);
      this.rightLegGroup.rotation.x = -stride * 0.92;
      this.rightShin.rotation.x = Math.max(0, stride * 1.05);
      this.leftUpperArm.rotation.set(-stride * 0.95, 0, 0.15);
      this.leftLowerArm.rotation.set(-0.8, 0, 0);
      this.rightUpperArm.rotation.set(stride * 0.95, 0, -0.15);
      this.rightLowerArm.rotation.set(-0.8, 0, 0);
    } else if (phase === 'PICKUP') {
      this.pelvisGroup.position.y = 0.72;
      this.torsoGroup.rotation.set(0.68, 0, 0);
      this.headGroup.rotation.set(-0.42, 0, 0);
      this.leftLegGroup.rotation.set(-0.55, 0, 0);
      this.leftShin.rotation.set(0.75, 0, 0);
      this.rightLegGroup.rotation.set(-0.3, 0, 0);
      this.rightShin.rotation.set(0.45, 0, 0);
      this.rightUpperArm.rotation.set(-1.35, 0, -0.12);
      this.rightLowerArm.rotation.set(-0.2, 0, 0);
      this.leftUpperArm.rotation.set(-0.5, 0, 0.35);
    } else {
      const p = Math.min(1, Math.max(0, progress));
      this.pelvisGroup.position.y = 0.92;
      this.torsoGroup.rotation.set(0.14 + p * 0.25, -0.35 + p * 0.65, 0);
      this.headGroup.rotation.set(-0.12, 0, 0);
      this.rightUpperArm.rotation.set(-Math.PI * 0.78 - p * Math.PI * 0.95, 0, -0.22);
      this.rightLowerArm.rotation.set(-0.25, 0, 0);
      this.leftUpperArm.rotation.set(-0.5 + p * 0.35, 0, 0.35);
      this.leftLegGroup.rotation.set(-0.25, 0, 0);
      this.leftShin.rotation.set(0.32, 0, 0);
      this.rightLegGroup.rotation.set(0.22, 0, 0);
      this.rightShin.rotation.set(0.18, 0, 0);
    }
  }

  /**
   * Batter / Non-Striker sprinting between creases for runs
   */
  public animateBatterSprint(clock: number) {
    const stride = Math.sin(clock * 13.5);
    this.pelvisGroup.position.y = 0.9 + Math.abs(stride) * 0.05;
    this.torsoGroup.rotation.set(0.24, 0, 0);
    this.headGroup.rotation.set(-0.14, 0, 0);
    this.leftLegGroup.rotation.x = stride * 0.8;
    this.leftShin.rotation.x = Math.max(0, -stride * 0.85);
    this.rightLegGroup.rotation.x = -stride * 0.8;
    this.rightShin.rotation.x = Math.max(0, stride * 0.85);
    this.leftUpperArm.rotation.set(-stride * 0.65 - 0.3, 0, 0.2);
    this.rightUpperArm.rotation.set(stride * 0.65 - 0.3, 0, -0.2);
    if (this.batGroup) {
      this.batGroup.position.set(this.isLHB ? -0.14 : 0.14, -0.02, 0.22);
      this.batGroup.rotation.set(0.95, 0, 0.25);
    }
  }

  public updateAnimation(delta: number, time: number) {
    if (this.role === 'BATSMAN') {
      if (this.activeShotType === 'NONE') {
        const tap = Math.sin(time * 6.5);
        const tapLift = Math.max(0, tap) * 0.04;

        if (this.batGroup) {
          this.batGroup.position.y = -0.02 + tapLift;
          this.batGroup.rotation.x = 0.55 + tapLift * 0.35;
        }

        this.leftUpperArm.rotation.x = -0.62 - tapLift * 0.5;
        this.rightUpperArm.rotation.x = -0.48 - tapLift * 0.5;
        this.torsoGroup.position.y = 0.09 + Math.sin(time * 3) * 0.008;
      }
    } else if (this.role === 'WICKETKEEPER') {
      this.pelvisGroup.position.y = 0.65 + Math.sin(time * 2.5) * 0.015;
      this.leftUpperArm.rotation.z = 0.3 + Math.sin(time * 2) * 0.04;
      this.rightUpperArm.rotation.z = -0.3 - Math.sin(time * 2) * 0.04;
    } else if (this.role === 'BOWLER') {
      this.torsoGroup.position.y = 0.10 + Math.sin(time * 2.2) * 0.006;
      this.leftUpperArm.rotation.x = -0.35 + Math.sin(time * 2.5) * 0.03;
      this.rightUpperArm.rotation.x = -0.35 - Math.sin(time * 2.5) * 0.03;
    } else if (this.role === 'FIELDER') {
      this.pelvisGroup.position.y = 0.88 + Math.sin(time * 2.0) * 0.006;
      this.torsoGroup.rotation.x = 0.28 + Math.sin(time * 1.8) * 0.015;
    }
  }

  public updateJersey(theme: JerseyTheme, name = this.playerName, num = this.playerNumber) {
    this.currentTheme = theme;
    this.playerName = name;
    this.playerNumber = num;

    const oldMap = this.jerseyMat.map;
    const newTex = createJerseyTexture(theme, name, num);
    this.jerseyMat.map = newTex;
    this.jerseyMat.needsUpdate = true;
    oldMap?.dispose();

    this.trouserMat.color.set(theme.trouserColor || theme.primaryColor);
    this.helmetMat.color.set(theme.helmetColor || theme.primaryColor);
    this.padMat.color.set(theme.padColor || '#f8fafc');
    this.collarMat.color.set(theme.collarColor || theme.secondaryColor);
  }

  public updateBatBrand(brand: BatBrand) {
    this.batBrand = brand;
    if (this.batGroup && this.batGroup.children[0]) {
      const blade = this.batGroup.children[0] as THREE.Mesh;
      const bladeMat = blade.material as THREE.MeshStandardMaterial;
      const oldMap = bladeMat.map;
      bladeMat.map = createBatWillowTexture(brand);
      bladeMat.needsUpdate = true;
      oldMap?.dispose();
    }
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
