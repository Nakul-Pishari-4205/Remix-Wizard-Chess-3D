// Procedural Checkmate VFX: Golden Holy Light Beam, Floating Light Motes, and Stained-Glass Shattering Cascade

export function createCheckmateVfxManager(THREE, scene, boardSurfaceY = 0.775) {
  const vfxRoot = new THREE.Group();
  vfxRoot.name = 'Checkmate_Holy_VFX';
  vfxRoot.visible = false;
  scene.add(vfxRoot);

  // Pre-allocated dynamic golden light (always visible=true with intensity=0 when idle to avoid mid-game shader recompiles)
  const holyBeamLight = new THREE.PointLight(0xffe184, 0, 10.5, 1.3);
  holyBeamLight.visible = true;
  scene.add(holyBeamLight);

  let beamActive = false;
  let beamTargetIntensity = 0;
  let beamCurrentIntensity = 0;
  let beamElapsed = 0;
  let shockwaveActive = false;
  let shockwaveElapsed = 0;
  let stainedGlassBurstCount = 0;

  // =========================================================================
  // 1. Volumetric Golden Holy Light Beam Shaders (Outer Halo + Inner Core + Floor Aura)
  // =========================================================================
  const beamSharedUniforms = {
    uTime: { value: 0 },
    uIntensity: { value: 0 },
    uColorCore: { value: new THREE.Color(0xfff5cc) },
    uColorOuter: { value: new THREE.Color(0xd4af37) }
  };

  function createBeamMaterial(coreBoost = 1.0, alphaMul = 0.55) {
    return new THREE.ShaderMaterial({
      uniforms: {
        uTime: beamSharedUniforms.uTime,
        uIntensity: beamSharedUniforms.uIntensity,
        uColorCore: beamSharedUniforms.uColorCore,
        uColorOuter: beamSharedUniforms.uColorOuter,
        uCoreBoost: { value: coreBoost },
        uAlphaMul: { value: alphaMul }
      },
      vertexShader: `
        varying vec2 vUv;
        varying vec3 vLocalPos;
        varying vec3 vViewNormal;
        varying vec3 vViewDir;

        void main() {
          vUv = uv;
          vLocalPos = position;
          vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
          vViewNormal = normalize(normalMatrix * normal);
          vViewDir = normalize(-mvPos.xyz);
          gl_Position = projectionMatrix * mvPos;
        }
      `,
      fragmentShader: `
        uniform float uTime;
        uniform float uIntensity;
        uniform vec3 uColorCore;
        uniform vec3 uColorOuter;
        uniform float uCoreBoost;
        uniform float uAlphaMul;

        varying vec2 vUv;
        varying vec3 vLocalPos;
        varying vec3 vViewNormal;
        varying vec3 vViewDir;

        void main() {
          // Cylindrical edge softness so volumetric cones blend organically without hard edges
          float ndotv = abs(dot(normalize(vViewNormal), normalize(vViewDir)));
          float edgeFade = pow(ndotv, 1.45);

          // Height attenuation: crisp anchor at altar surface, soft atmospheric fade toward cathedral vault
          float baseFade = smoothstep(0.0, 0.10, vUv.y);
          float topFade = pow(clamp(1.0 - vUv.y, 0.0, 1.0), 0.72);
          float heightMask = baseFade * topFade;

          // Animated fluted god-ray curtains
          float angle = atan(vLocalPos.z, vLocalPos.x);
          float rayA = 0.5 + 0.5 * sin(angle * 7.0 + uTime * 0.85);
          float rayB = 0.5 + 0.5 * sin(angle * 13.0 - uTime * 0.55 + vUv.y * 2.2);
          float rays = 0.55 + 0.45 * pow(rayA * 0.65 + rayB * 0.35, 1.4);

          // Shimmering vertical ascending wave
          float shimmer = 0.88 + 0.12 * sin(vUv.y * 14.0 - uTime * 2.6 + angle * 3.0);

          vec3 col = mix(uColorOuter, uColorCore, clamp(edgeFade * 0.72 + (1.0 - vUv.y) * 0.35, 0.0, 1.0));
          float alpha = edgeFade * heightMask * rays * shimmer * uAlphaMul * uIntensity * uCoreBoost;

          gl_FragColor = vec4(col * (1.15 * uCoreBoost), clamp(alpha, 0.0, 0.92));
        }
      `,
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending
    });
  }

  const BEAM_HEIGHT = 8.4;
  const outerConeGeo = new THREE.CylinderGeometry(0.32, 0.92, BEAM_HEIGHT, 40, 1, true);
  const outerConeMat = createBeamMaterial(0.9, 0.38);
  const outerConeMesh = new THREE.Mesh(outerConeGeo, outerConeMat);
  outerConeMesh.position.y = BEAM_HEIGHT * 0.5;
  vfxRoot.add(outerConeMesh);

  const innerConeGeo = new THREE.CylinderGeometry(0.11, 0.42, BEAM_HEIGHT, 32, 1, true);
  const innerConeMat = createBeamMaterial(1.35, 0.52);
  const innerConeMesh = new THREE.Mesh(innerConeGeo, innerConeMat);
  innerConeMesh.position.y = BEAM_HEIGHT * 0.5;
  vfxRoot.add(innerConeMesh);

  // Sanctum Altar Ground Glow Disc
  const floorAuraGeo = new THREE.CircleGeometry(0.98, 48);
  floorAuraGeo.rotateX(-Math.PI / 2);
  const floorAuraMat = new THREE.ShaderMaterial({
    uniforms: {
      uTime: beamSharedUniforms.uTime,
      uIntensity: beamSharedUniforms.uIntensity,
      uColorCore: beamSharedUniforms.uColorCore,
      uColorOuter: beamSharedUniforms.uColorOuter
    },
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform float uIntensity;
      uniform vec3 uColorCore;
      uniform vec3 uColorOuter;
      varying vec2 vUv;

      void main() {
        vec2 centered = vUv - 0.5;
        float r = length(centered) * 2.0;
        float radial = pow(clamp(1.0 - r, 0.0, 1.0), 2.1);
        float angle = atan(centered.y, centered.x);
        float sunSpokes = 0.85 + 0.15 * sin(angle * 12.0 + uTime * 1.4);
        vec3 col = mix(uColorOuter, uColorCore, clamp(radial * 1.25, 0.0, 1.0));
        float alpha = radial * sunSpokes * 0.68 * uIntensity;
        gl_FragColor = vec4(col, clamp(alpha, 0.0, 0.9));
      }
    `,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending
  });
  const floorAuraMesh = new THREE.Mesh(floorAuraGeo, floorAuraMat);
  floorAuraMesh.position.y = 0.017;
  vfxRoot.add(floorAuraMesh);

  // Expanding Golden Checkmate Shockwave Ring
  const shockwaveGeo = new THREE.RingGeometry(0.14, 0.25, 48);
  shockwaveGeo.rotateX(-Math.PI / 2);
  const shockwaveMat = new THREE.MeshBasicMaterial({
    color: 0xffe48f,
    transparent: true,
    opacity: 0,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending
  });
  const shockwaveMesh = new THREE.Mesh(shockwaveGeo, shockwaveMat);
  shockwaveMesh.position.y = 0.022;
  shockwaveMesh.visible = false;
  vfxRoot.add(shockwaveMesh);

  // =========================================================================
  // 2. Floating Golden Holy Light Motes (180 GPU-Animated Ascending Sparkles)
  // =========================================================================
  const MOTE_COUNT = 180;
  const moteGeo = new THREE.BufferGeometry();
  const motePositions = new Float32Array(MOTE_COUNT * 3);
  const moteSeeds = new Float32Array(MOTE_COUNT);
  const moteSpeeds = new Float32Array(MOTE_COUNT);
  const moteSizes = new Float32Array(MOTE_COUNT);

  for (let i = 0; i < MOTE_COUNT; i++) {
    const theta = Math.random() * Math.PI * 2;
    const rad = 0.06 + Math.pow(Math.random(), 0.7) * 0.68;
    const y = Math.random() * 7.6;
    motePositions[i * 3 + 0] = Math.cos(theta) * rad;
    motePositions[i * 3 + 1] = y;
    motePositions[i * 3 + 2] = Math.sin(theta) * rad;
    moteSeeds[i] = Math.random() * 100.0;
    moteSpeeds[i] = 0.42 + Math.random() * 0.85;
    moteSizes[i] = 10.0 + Math.random() * 18.0;
  }
  moteGeo.setAttribute('position', new THREE.BufferAttribute(motePositions, 3));
  moteGeo.setAttribute('aSeed', new THREE.BufferAttribute(moteSeeds, 1));
  moteGeo.setAttribute('aSpeed', new THREE.BufferAttribute(moteSpeeds, 1));
  moteGeo.setAttribute('aSize', new THREE.BufferAttribute(moteSizes, 1));

  const moteMat = new THREE.ShaderMaterial({
    uniforms: {
      uTime: beamSharedUniforms.uTime,
      uIntensity: beamSharedUniforms.uIntensity,
      uColorCore: beamSharedUniforms.uColorCore,
      uColorOuter: beamSharedUniforms.uColorOuter
    },
    vertexShader: `
      attribute float aSeed;
      attribute float aSpeed;
      attribute float aSize;

      uniform float uTime;
      uniform float uIntensity;

      varying float vAlpha;
      varying float vTone;

      void main() {
        float heightSpan = 7.6;
        float y = mod(position.y + uTime * aSpeed, heightSpan);
        float heightNorm = y / heightSpan;

        // Gentle helical swirl as motes ascend through the holy beam
        float swirl = uTime * (0.45 + mod(aSeed, 0.4)) + aSeed;
        float taper = mix(1.0, 0.42, heightNorm);
        vec3 p = vec3(
          position.x * taper + cos(swirl) * 0.07,
          y,
          position.z * taper + sin(swirl) * 0.07
        );

        float verticalFade = smoothstep(0.0, 0.10, heightNorm) * smoothstep(1.0, 0.62, heightNorm);
        float twinkle = 0.6 + 0.4 * sin(uTime * 3.8 + aSeed * 6.2831);
        vAlpha = verticalFade * twinkle * clamp(uIntensity, 0.0, 1.4);
        vTone = fract(aSeed * 0.37);

        vec4 mvPosition = modelViewMatrix * vec4(p, 1.0);
        gl_PointSize = clamp(aSize * (3.2 / max(0.7, -mvPosition.z)), 2.0, 32.0);
        gl_Position = projectionMatrix * mvPosition;
      }
    `,
    fragmentShader: `
      uniform vec3 uColorCore;
      uniform vec3 uColorOuter;
      varying float vAlpha;
      varying float vTone;

      void main() {
        float dist = length(gl_PointCoord - vec2(0.5));
        if (dist > 0.5) discard;
        float glow = pow(1.0 - dist * 2.0, 1.85);
        vec3 col = mix(uColorOuter, uColorCore, vTone);
        gl_FragColor = vec4(col * 1.4, glow * vAlpha);
      }
    `,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending
  });
  const holyMotesPoints = new THREE.Points(moteGeo, moteMat);
  holyMotesPoints.frustumCulled = false;
  vfxRoot.add(holyMotesPoints);

  // =========================================================================
  // 3. Stained-Glass Shattering Geometry & Jewel-Toned Material Pool
  // =========================================================================
  function createFacetedShardGeo(points2D) {
    const shape = new THREE.Shape();
    shape.moveTo(points2D[0][0], points2D[0][1]);
    for (let i = 1; i < points2D.length; i++) {
      shape.lineTo(points2D[i][0], points2D[i][1]);
    }
    shape.closePath();
    const geo = new THREE.ExtrudeGeometry(shape, {
      depth: 0.14,
      bevelEnabled: true,
      bevelSegments: 1,
      steps: 1,
      bevelSize: 0.03,
      bevelThickness: 0.03
    });
    geo.center();
    return geo;
  }

  const sharedGlassGeos = [
    createFacetedShardGeo([
      [0, 0.85],
      [0.42, 0.1],
      [0.08, -0.78],
      [-0.36, -0.12]
    ]),
    createFacetedShardGeo([
      [-0.1, 0.9],
      [0.52, -0.32],
      [-0.44, -0.58]
    ]),
    createFacetedShardGeo([
      [0, 0.72],
      [0.48, 0.25],
      [0.24, -0.72],
      [-0.32, -0.45],
      [-0.42, 0.18]
    ])
  ];

  const stainedGlassMaterials = [
    { color: 0xe63946, emissive: 0x991b2b }, // Cathedral Ruby
    { color: 0x3a86ff, emissive: 0x164ea8 }, // Cobalt Sapphire
    { color: 0x2ec4b6, emissive: 0x0d7a70 }, // Emerald Verdigris
    { color: 0x9b5de5, emissive: 0x4f1f96 }, // Amethyst Violet
    { color: 0xffb703, emissive: 0xa66300 }, // Amber Gold
    { color: 0xff70a6, emissive: 0x9e1b52 }  // Rose Lancet
  ].map(
    (swatch) =>
      new THREE.MeshStandardMaterial({
        color: swatch.color,
        emissive: swatch.emissive,
        emissiveIntensity: 0.85,
        roughness: 0.10,
        metalness: 0.16,
        transparent: true,
        opacity: 0.88,
        side: THREE.DoubleSide
      })
  );

  const stainedGlassShards = [];

  function spawnShardCluster(originX, originY, originZ, count, spreadRadius, speedScale, fallBiasY) {
    for (let i = 0; i < count; i++) {
      const geo = sharedGlassGeos[i % sharedGlassGeos.length];
      const mat = stainedGlassMaterials[(i + Math.floor(Math.random() * 6)) % stainedGlassMaterials.length];
      const mesh = new THREE.Mesh(geo, mat);
      const baseScale = 0.030 + Math.random() * 0.044;
      mesh.scale.setScalar(baseScale);

      const angle = Math.random() * Math.PI * 2;
      const r = Math.random() * spreadRadius;
      mesh.position.set(
        originX + Math.cos(angle) * r,
        originY + (Math.random() - 0.5) * 0.85,
        originZ + Math.sin(angle) * r
      );
      mesh.rotation.set(Math.random() * Math.PI, Math.random() * Math.PI, Math.random() * Math.PI);
      scene.add(mesh);

      const outSpeed = (0.45 + Math.random() * 1.65) * speedScale;
      stainedGlassShards.push({
        mesh,
        baseScale,
        vel: new THREE.Vector3(
          Math.cos(angle) * outSpeed + (Math.random() - 0.5) * 0.45,
          fallBiasY + (Math.random() - 0.3) * 1.15,
          Math.sin(angle) * outSpeed + (Math.random() - 0.5) * 0.45
        ),
        rotVel: new THREE.Vector3(
          (Math.random() - 0.5) * 12,
          (Math.random() - 0.5) * 12,
          (Math.random() - 0.5) * 12
        ),
        life: 3.2 + Math.random() * 1.6,
        maxLife: 4.8
      });
    }
  }

  function startHolyBeam(kingWorldPos) {
    vfxRoot.position.set(kingWorldPos.x, boardSurfaceY, kingWorldPos.z);
    vfxRoot.visible = true;
    beamActive = true;
    beamElapsed = 0;
    beamTargetIntensity = 0.72;
    beamCurrentIntensity = Math.max(beamCurrentIntensity, 0.08);
    holyBeamLight.position.set(kingWorldPos.x, boardSurfaceY + 1.35, kingWorldPos.z);
    holyBeamLight.intensity = 2.6;
  }

  function triggerShatterImpact(kingImpactPos, beamCenterPos = kingImpactPos) {
    beamActive = true;
    vfxRoot.visible = true;
    beamTargetIntensity = 1.35;
    beamCurrentIntensity = Math.max(beamCurrentIntensity, 1.18);
    holyBeamLight.position.set(beamCenterPos.x, boardSurfaceY + 1.45, beamCenterPos.z);
    holyBeamLight.intensity = 9.2;

    shockwaveActive = true;
    shockwaveElapsed = 0;
    shockwaveMesh.visible = true;
    shockwaveMesh.scale.setScalar(1);
    shockwaveMat.opacity = 0.92;

    // 1. Prismatic stained-glass cascade pouring down through the golden beam above the King
    spawnShardCluster(beamCenterPos.x, boardSurfaceY + 3.4, beamCenterPos.z, 64, 0.92, 0.95, 0.35);

    // 2. Cathedral Rose Window & Narthex Triptych & Lancet Clerestory shattering explosions
    spawnShardCluster(0, 5.4, -15.4, 18, 1.8, 1.25, 0.8);
    spawnShardCluster(0, 5.4, 15.4, 18, 1.8, 1.25, 0.8);
    spawnShardCluster(-4.8, 4.6, 0, 12, 1.2, 1.1, 0.6);
    spawnShardCluster(4.8, 4.6, 0, 12, 1.2, 1.1, 0.6);

    stainedGlassBurstCount += 1;
  }

  function update(dt, elapsedTotal, onGlassBounce = null) {
    beamSharedUniforms.uTime.value = elapsedTotal;

    if (beamActive) {
      beamElapsed += dt;
      // Gentle settle after initial peak impact surge
      const target = beamElapsed > 2.2 ? 0.95 : beamTargetIntensity;
      beamCurrentIntensity += (target - beamCurrentIntensity) * Math.min(1, dt * 5.2);
      const pulse = 1.0 + Math.sin(elapsedTotal * 2.4) * 0.08;
      beamSharedUniforms.uIntensity.value = beamCurrentIntensity * pulse;

      const lightTarget = beamElapsed > 1.8 ? 4.8 : 8.2;
      holyBeamLight.intensity += (lightTarget - holyBeamLight.intensity) * Math.min(1, dt * 4.5);
    } else if (beamCurrentIntensity > 0.001) {
      beamCurrentIntensity = Math.max(0, beamCurrentIntensity - dt * 2.8);
      beamSharedUniforms.uIntensity.value = beamCurrentIntensity;
      holyBeamLight.intensity = Math.max(0, holyBeamLight.intensity - dt * 12);
      if (beamCurrentIntensity <= 0.001) {
        vfxRoot.visible = false;
      }
    }

    if (shockwaveActive) {
      shockwaveElapsed += dt;
      const u = Math.min(1, shockwaveElapsed / 0.85);
      const easeOut = 1 - Math.pow(1 - u, 3);
      shockwaveMesh.scale.setScalar(1 + easeOut * 6.2);
      shockwaveMat.opacity = Math.max(0, 0.92 * (1 - u) * (1 - u));
      if (u >= 1) {
        shockwaveActive = false;
        shockwaveMesh.visible = false;
      }
    }

    for (let i = stainedGlassShards.length - 1; i >= 0; i--) {
      const s = stainedGlassShards[i];
      s.life -= dt;
      if (s.life <= 0) {
        scene.remove(s.mesh);
        stainedGlassShards.splice(i, 1);
        continue;
      }

      // Lighter gravitational fall + crystalline flutter drag
      s.vel.y -= 5.8 * dt;
      s.vel.x *= Math.max(0.92, 1 - 0.18 * dt);
      s.vel.z *= Math.max(0.92, 1 - 0.18 * dt);
      s.mesh.position.addScaledVector(s.vel, dt);

      const floorY = Math.abs(s.mesh.position.x) < 1.65 && Math.abs(s.mesh.position.z) < 1.65 ? boardSurfaceY + 0.018 : 0.04;
      if (s.mesh.position.y < floorY) {
        if (s.vel.y < -0.55 && typeof onGlassBounce === 'function') {
          onGlassBounce(s.mesh.position.x, -s.vel.y);
        }
        s.mesh.position.y = floorY;
        s.vel.y *= -0.42;
        s.vel.x *= 0.68;
        s.vel.z *= 0.68;
      }

      s.mesh.rotation.x += s.rotVel.x * dt;
      s.mesh.rotation.y += s.rotVel.y * dt;
      s.mesh.rotation.z += s.rotVel.z * dt;

      if (s.life < 0.7) {
        const shrink = Math.max(0.01, s.life / 0.7);
        s.mesh.scale.setScalar(s.baseScale * shrink);
      }
    }
  }

  function clear() {
    beamActive = false;
    beamTargetIntensity = 0;
    beamCurrentIntensity = 0;
    beamElapsed = 0;
    shockwaveActive = false;
    shockwaveElapsed = 0;
    beamSharedUniforms.uIntensity.value = 0;
    holyBeamLight.intensity = 0;
    shockwaveMesh.visible = false;
    vfxRoot.visible = false;

    for (const s of stainedGlassShards) {
      scene.remove(s.mesh);
    }
    stainedGlassShards.length = 0;
  }

  function getVfxState() {
    return {
      holyBeamActive: beamActive,
      holyBeamIntensity: Number(beamCurrentIntensity.toFixed(3)),
      holyMoteCount: beamActive ? MOTE_COUNT : 0,
      stainedGlassShardCount: stainedGlassShards.length,
      stainedGlassBurstCount
    };
  }

  return {
    startHolyBeam,
    triggerShatterImpact,
    update,
    clear,
    getVfxState
  };
}
