// Procedural Cathedral & Chessboard Environment Themes
// Supports live switching between Obsidian Gothic, White Marble, and Blood-Stone.

export const THEME_STORAGE_KEY = 'wizard_chess_theme';

export const CATHEDRAL_THEMES = [
  {
    id: 'obsidian',
    name: 'Obsidian Gothic',
    shortName: 'Obsidian',
    swatchLight: '#dcd3c2',
    swatchDark: '#14171f',
    swatchAccent: '#d4af37',
    lightSquare: {
      baseColor: '#dcd3c2',
      veinColor: 'rgba(132, 118, 96, 0.22)',
      speckColor: 'rgba(65, 58, 48, 0.16)',
      roughness: 0.38,
      metalness: 0.06,
      veinCount: 7
    },
    darkSquare: {
      baseColor: '#14171f',
      veinColor: 'rgba(116, 128, 152, 0.16)',
      speckColor: 'rgba(212, 175, 55, 0.09)',
      roughness: 0.28,
      metalness: 0.18,
      veinCount: 6
    },
    altarTexture: null, // Uses native GLB Obsidian Altar baked texture
    boardTrim: {
      color: 0xd4af37,
      roughness: 0.26,
      metalness: 0.86
    },
    coordMarker: {
      color: 0xf7dca2,
      emissive: 0xd99e32,
      emissiveIntensity: 1.05,
      opacity: 0.90
    },
    graveyard: {
      slateColor: 0x191c24,
      slateRoughness: 0.76,
      trimColor: 0x2a2d36,
      trimRoughness: 0.66,
      plotColor: 0x22262e,
      ironColor: 0x151820,
      ironRoughness: 0.34,
      lanternColor: 0xffd28a,
      lanternEmissive: 0xff9b38,
      lanternIntensity: 1.65
    },
    stone: {
      wallColor: [1.0, 1.0, 1.0],
      columnColor: [1.0, 1.0, 1.0],
      floorColor: [1.0, 1.0, 1.0],
      altarColor: [1.0, 1.0, 1.0],
      runeColor: [1.0, 0.96, 0.88],
      runeEmissiveIntensity: 0.22,
      wallRoughness: 0.78,
      floorRoughness: 0.80,
      altarRoughness: 0.36,
      wallEnvIntensity: 0.45,
      colEnvIntensity: 0.48,
      floorEnvIntensity: 0.36,
      fireBounceColor: [1.0, 0.54, 0.20],
      windowGrazeColor: [0.84, 0.89, 0.96]
    },
    atmosphere: {
      background: 0x070a12,
      fogColor: 0x080b14,
      fogDensity: 0.015,
      exposure: 1.24,
      envIntensity: 0.24,
      hemiSky: 0xd8ccb8,
      hemiGround: 0x261d14,
      hemiIntensity: 0.62,
      keyColor: 0xfff0d6,
      keyIntensity: 2.55,
      rimColor: 0xd8cbb8,
      rimIntensity: 0.72,
      southFillColor: 0xffe4c0,
      southFillIntensity: 0.52,
      sideLightColor: 0x90beff,
      sideLightIntensity: 4.2,
      northLightColor: 0x9bc4ff,
      northLightIntensity: 6.4,
      southLightColor: 0xffb85c,
      southLightIntensity: 6.4,
      brazierLightColor: 0xff8e32,
      glassColor: 0xdbeeff,
      glassEmissive: 0x68a8ff,
      glassEmissiveIntensity: 2.65,
      amberGlassColor: 0xffe6b8,
      amberGlassEmissive: 0xffa033,
      amberGlassEmissiveIntensity: 2.45
    }
  },
  {
    id: 'marble',
    name: 'White Marble',
    shortName: 'Marble',
    swatchLight: '#f3efe6',
    swatchDark: '#6c7685',
    swatchAccent: '#e6d39a',
    lightSquare: {
      baseColor: '#f3efe6',
      veinColor: 'rgba(155, 162, 174, 0.34)',
      speckColor: 'rgba(210, 204, 192, 0.25)',
      roughness: 0.22,
      metalness: 0.06,
      veinCount: 11
    },
    darkSquare: {
      baseColor: '#697382',
      veinColor: 'rgba(232, 236, 244, 0.28)',
      speckColor: 'rgba(42, 48, 60, 0.22)',
      roughness: 0.24,
      metalness: 0.12,
      veinCount: 10
    },
    altarTexture: {
      baseColor: '#dfd9cc',
      veinColor: 'rgba(130, 138, 152, 0.38)',
      speckColor: 'rgba(175, 168, 154, 0.22)',
      veinCount: 14
    },
    boardTrim: {
      color: 0xe6d49a,
      roughness: 0.22,
      metalness: 0.88
    },
    coordMarker: {
      color: 0x3b4861,
      emissive: 0x5c7eb8,
      emissiveIntensity: 0.72,
      opacity: 0.92
    },
    graveyard: {
      slateColor: 0xd8d3c8,
      slateRoughness: 0.42,
      trimColor: 0xebe6dc,
      trimRoughness: 0.34,
      plotColor: 0xc2bcb0,
      ironColor: 0x8e96a4,
      ironRoughness: 0.26,
      lanternColor: 0xfff0c8,
      lanternEmissive: 0xffcc6e,
      lanternIntensity: 1.45
    },
    stone: {
      wallColor: [1.66, 1.63, 1.56],
      columnColor: [1.72, 1.69, 1.63],
      floorColor: [1.56, 1.54, 1.49],
      altarColor: [1.14, 1.12, 1.08],
      runeColor: [1.15, 1.08, 0.90],
      runeEmissiveIntensity: 0.18,
      wallRoughness: 0.56,
      floorRoughness: 0.48,
      altarRoughness: 0.26,
      wallEnvIntensity: 0.62,
      colEnvIntensity: 0.66,
      floorEnvIntensity: 0.54,
      fireBounceColor: [1.0, 0.80, 0.56],
      windowGrazeColor: [0.94, 0.97, 1.0]
    },
    atmosphere: {
      background: 0x1b2230,
      fogColor: 0x212938,
      fogDensity: 0.011,
      exposure: 1.32,
      envIntensity: 0.34,
      hemiSky: 0xf6f8ff,
      hemiGround: 0xc2b8a8,
      hemiIntensity: 0.94,
      keyColor: 0xfffaf0,
      keyIntensity: 2.75,
      rimColor: 0xe6efff,
      rimIntensity: 0.88,
      southFillColor: 0xfff0d8,
      southFillIntensity: 0.68,
      sideLightColor: 0xc8e4ff,
      sideLightIntensity: 5.2,
      northLightColor: 0xbce6ff,
      northLightIntensity: 7.4,
      southLightColor: 0xffe2a8,
      southLightIntensity: 7.0,
      brazierLightColor: 0xffad5c,
      glassColor: 0xebf8ff,
      glassEmissive: 0x8fd4ff,
      glassEmissiveIntensity: 2.85,
      amberGlassColor: 0xfff2d2,
      amberGlassEmissive: 0xffc864,
      amberGlassEmissiveIntensity: 2.4
    }
  },
  {
    id: 'bloodstone',
    name: 'Blood-Stone',
    shortName: 'Blood-Stone',
    swatchLight: '#b99b96',
    swatchDark: '#2b0a11',
    swatchAccent: '#c46c45',
    lightSquare: {
      baseColor: '#b99b96',
      veinColor: 'rgba(130, 38, 46, 0.34)',
      speckColor: 'rgba(64, 24, 28, 0.22)',
      roughness: 0.36,
      metalness: 0.08,
      veinCount: 10
    },
    darkSquare: {
      baseColor: '#2a0910',
      veinColor: 'rgba(186, 44, 58, 0.38)',
      speckColor: 'rgba(220, 88, 62, 0.16)',
      roughness: 0.26,
      metalness: 0.20,
      veinCount: 11
    },
    altarTexture: {
      baseColor: '#270a10',
      veinColor: 'rgba(176, 38, 52, 0.42)',
      speckColor: 'rgba(110, 26, 32, 0.26)',
      veinCount: 13
    },
    boardTrim: {
      color: 0xc46c45,
      roughness: 0.27,
      metalness: 0.86
    },
    coordMarker: {
      color: 0xffc0aa,
      emissive: 0xe6452e,
      emissiveIntensity: 1.18,
      opacity: 0.92
    },
    graveyard: {
      slateColor: 0x220d12,
      slateRoughness: 0.72,
      trimColor: 0x3a161e,
      trimRoughness: 0.58,
      plotColor: 0x2d1118,
      ironColor: 0x190b0e,
      ironRoughness: 0.32,
      lanternColor: 0xffa68a,
      lanternEmissive: 0xff4628,
      lanternIntensity: 1.85
    },
    stone: {
      wallColor: [0.98, 0.46, 0.48],
      columnColor: [1.04, 0.48, 0.50],
      floorColor: [0.92, 0.42, 0.44],
      altarColor: [1.06, 0.76, 0.78],
      runeColor: [1.0, 0.58, 0.42],
      runeEmissiveIntensity: 0.38,
      wallRoughness: 0.74,
      floorRoughness: 0.74,
      altarRoughness: 0.30,
      wallEnvIntensity: 0.46,
      colEnvIntensity: 0.50,
      floorEnvIntensity: 0.40,
      fireBounceColor: [1.0, 0.26, 0.18],
      windowGrazeColor: [0.94, 0.42, 0.48]
    },
    atmosphere: {
      background: 0x100508,
      fogColor: 0x15060b,
      fogDensity: 0.016,
      exposure: 1.26,
      envIntensity: 0.26,
      hemiSky: 0xdca0a6,
      hemiGround: 0x2c0e12,
      hemiIntensity: 0.66,
      keyColor: 0xffe4d8,
      keyIntensity: 2.55,
      rimColor: 0xe68894,
      rimIntensity: 0.78,
      southFillColor: 0xffbfa4,
      southFillIntensity: 0.56,
      sideLightColor: 0xd6526c,
      sideLightIntensity: 4.8,
      northLightColor: 0xde4262,
      northLightIntensity: 6.8,
      southLightColor: 0xff7038,
      southLightIntensity: 6.8,
      brazierLightColor: 0xff5a24,
      glassColor: 0xffb8c4,
      glassEmissive: 0xd93658,
      glassEmissiveIntensity: 2.75,
      amberGlassColor: 0xffc6a4,
      amberGlassEmissive: 0xff5a26,
      amberGlassEmissiveIntensity: 2.55
    }
  }
];

export const CATHEDRAL_THEME_MAP = Object.fromEntries(
  CATHEDRAL_THEMES.map((theme) => [theme.id, theme])
);

export function getSavedThemeId() {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      const saved = window.localStorage.getItem(THEME_STORAGE_KEY);
      if (saved && CATHEDRAL_THEME_MAP[saved]) return saved;
    }
  } catch {
    // Ignore storage restriction
  }
  return 'obsidian';
}

export function saveThemeId(themeId) {
  try {
    if (typeof window !== 'undefined' && window.localStorage && CATHEDRAL_THEME_MAP[themeId]) {
      window.localStorage.setItem(THEME_STORAGE_KEY, themeId);
    }
  } catch {
    // Ignore storage restriction
  }
}

function seededRand(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

/**
 * Generates and caches crisp veined mineral stone CanvasTextures for board tiles & altar slabs.
 */
export function createStoneSurfaceTexture(THREE, spec, seed = 17, maxAniso = 8) {
  if (!spec || typeof document === 'undefined') return null;

  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  const rng = seededRand(seed);

  // Neutral white/stone background so material.color remains white & crisp when mapped
  ctx.fillStyle = spec.baseColor;
  ctx.fillRect(0, 0, size, size);

  // Subtle tonal mottling patches
  for (let i = 0; i < 18; i++) {
    const x = rng() * size;
    const y = rng() * size;
    const r = 24 + rng() * 58;
    const grad = ctx.createRadialGradient(x, y, 2, x, y, r);
    grad.addColorStop(0, spec.speckColor);
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = grad;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }

  // Organic diagonal mineral veins
  const veinCount = spec.veinCount || 8;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (let v = 0; v < veinCount; v++) {
    ctx.beginPath();
    let x = rng() * size;
    let y = v % 2 === 0 ? 0 : rng() * size * 0.35;
    ctx.moveTo(x, y);
    const steps = 6;
    const driftX = (rng() - 0.35) * 44;
    for (let s = 1; s <= steps; s++) {
      x += driftX + (rng() - 0.5) * 32;
      y += size / steps + (rng() - 0.5) * 14;
      ctx.lineTo(x, y);
    }
    ctx.strokeStyle = spec.veinColor;
    ctx.lineWidth = 0.8 + rng() * 2.1;
    ctx.stroke();
  }

  // Fine mineral flecks
  ctx.fillStyle = spec.speckColor;
  for (let i = 0; i < 65; i++) {
    const px = rng() * size;
    const py = rng() * size;
    const pr = 0.6 + rng() * 1.4;
    ctx.beginPath();
    ctx.arc(px, py, pr, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = Math.min(8, maxAniso || 8);
  tex.needsUpdate = true;
  return tex;
}

/**
 * Generates a crisp, glowing gothic algebraic coordinate glyph CanvasTexture ('a'-'h', '1'-'8')
 * framed by delicate inlaid corner filigree and soft rune luminance.
 */
export function createGothicCoordinateTexture(THREE, label, maxAniso = 8) {
  if (typeof document === 'undefined') return null;

  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  ctx.clearRect(0, 0, size, size);

  // Soft central rune luminescence aura
  const aura = ctx.createRadialGradient(size * 0.5, size * 0.5, 4, size * 0.5, size * 0.5, size * 0.44);
  aura.addColorStop(0.0, 'rgba(255, 255, 255, 0.26)');
  aura.addColorStop(0.45, 'rgba(255, 255, 255, 0.10)');
  aura.addColorStop(1.0, 'rgba(255, 255, 255, 0.0)');
  ctx.fillStyle = aura;
  ctx.fillRect(0, 0, size, size);

  // Subtle gothic corner filigree ticks
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.34)';
  ctx.lineWidth = 2;
  const pad = 16;
  const arm = 12;
  const corners = [
    [pad, pad, 1, 1],
    [size - pad, pad, -1, 1],
    [pad, size - pad, 1, -1],
    [size - pad, size - pad, -1, -1]
  ];
  for (const [cx, cy, sx, sy] of corners) {
    ctx.beginPath();
    ctx.moveTo(cx + sx * arm, cy);
    ctx.lineTo(cx, cy);
    ctx.lineTo(cx, cy + sy * arm);
    ctx.stroke();
  }

  // Crisp glowing serif / gothic glyph
  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '700 66px "Cinzel", "Georgia", "Times New Roman", serif';
  ctx.shadowColor = 'rgba(255, 255, 255, 0.85)';
  ctx.shadowBlur = 14;
  ctx.fillStyle = '#ffffff';
  ctx.fillText(String(label), size * 0.5, size * 0.53);
  // Crisp inner glyph pass
  ctx.shadowBlur = 0;
  ctx.fillStyle = 'rgba(255, 255, 255, 0.96)';
  ctx.fillText(String(label), size * 0.5, size * 0.53);
  ctx.restore();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(8, maxAniso || 8);
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.needsUpdate = true;
  return tex;
}

