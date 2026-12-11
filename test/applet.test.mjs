import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

const ROOT = process.cwd();

test('Simplified Single-Player HUD in src/App.tsx excludes speed sliders, notation script bar, and multiplayer lobby', () => {
  const appTsx = fs.readFileSync(path.join(ROOT, 'src/App.tsx'), 'utf-8');

  // Must include simplified game & camera controls
  for (const requiredId of [
    'btn-side-toggle',
    'btn-ai-move',
    'btn-reset',
    'btn-cam-player',
    'btn-cam-top',
    'btn-cam-side',
    'btn-cam-wide',
    'btn-hide-ui',
    'controls-hint',
    'captured-tray'
  ]) {
    assert.ok(appTsx.includes(`id="${requiredId}"`), `Missing required HUD control #${requiredId}`);
  }

  // Must NOT include camera speed sliders, script mode bar, or multiplayer lobby
  for (const forbiddenId of [
    'cam-speed-wrap',
    'input-cam-speed',
    'rot-speed-wrap',
    'input-rot-speed',
    'script-bar',
    'btn-script-modal',
    'btn-script-prev',
    'btn-script-next',
    'btn-lobby',
    'lobby-modal',
    'room-pill',
    'btn-checkmate-stepback'
  ]) {
    assert.ok(!appTsx.includes(forbiddenId), `Forbidden UI element #${forbiddenId} found in App.tsx`);
  }
});

test('All 7 compressed 3D assets (.glb.gz.b64) decode and gunzip to valid glTF 2.0 binary models', () => {
  const expectedModels = [
    'option8_cathedral',
    'pawn_white',
    'rook_white',
    'knight_white',
    'bishop_white',
    'queen_white',
    'king_white'
  ];

  for (const name of expectedModels) {
    const b64Path = path.join(ROOT, 'public/assets/glb', `${name}.glb.gz.b64`);
    assert.ok(fs.existsSync(b64Path), `Missing 3D asset ${b64Path}`);
    const b64Text = fs.readFileSync(b64Path, 'utf-8').trim();
    assert.ok(b64Text.length > 1000, `Asset ${name}.glb.gz.b64 is unexpectedly small`);

    const gzBuf = Buffer.from(b64Text, 'base64');
    const glbBuf = zlib.gunzipSync(gzBuf);

    const magic = glbBuf.toString('ascii', 0, 4);
    const version = glbBuf.readUInt32LE(4);
    const totalLen = glbBuf.readUInt32LE(8);
    assert.equal(magic, 'glTF', `Invalid glTF magic header for ${name}`);
    assert.equal(version, 2, `Invalid glTF version for ${name}`);
    assert.equal(totalLen, glbBuf.length, `Mismatched glTF byte length for ${name}`);
  }
});

test('Move History Ledger and How to Play modal are wired in App.tsx and wizardChessEngine.js', () => {
  const appTsx = fs.readFileSync(path.join(ROOT, 'src/App.tsx'), 'utf-8');
  const engineJs = fs.readFileSync(path.join(ROOT, 'src/wizardChessEngine.js'), 'utf-8');

  for (const requiredId of [
    'move-ledger',
    'btn-ledger-toggle',
    'btn-how-to-play',
    'how-to-play-overlay',
    'btn-close-how-to-play'
  ]) {
    assert.ok(appTsx.includes(`id="${requiredId}"`), `Missing HUD element #${requiredId}`);
  }

  assert.ok(appTsx.includes('wizardchess:history'), 'App.tsx should listen for wizardchess:history updates');
  assert.ok(engineJs.includes('function getAlgebraicBase('), 'Engine should compute Standard Algebraic Notation');
  assert.ok(engineJs.includes('emitMoveHistoryUpdate()'), 'Engine should emit move history updates');

  const creditMatches = appTsx.match(/Created by Pishari Nakul/g) || [];
  assert.ok(creditMatches.length >= 7, `Expected creator credit in all UI sections, found ${creditMatches.length}`);

  for (const clockId of ['chess-clock', 'clock-white', 'clock-black', 'btn-clock-pause']) {
    assert.ok(appTsx.includes(`id="${clockId}"`), `Missing chess clock element #${clockId}`);
  }
  assert.ok(engineJs.includes('function triggerTimeout('), 'Engine should handle clock timeouts via triggerTimeout');
});

test('Homepage gateway and cross-device responsive safeguards are wired cleanly', () => {
  const indexHtml = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf-8');
  const appTsx = fs.readFileSync(path.join(ROOT, 'src/App.tsx'), 'utf-8');
  const stylesCss = fs.readFileSync(path.join(ROOT, 'src/styles.css'), 'utf-8');
  const engineJs = fs.readFileSync(path.join(ROOT, 'src/wizardChessEngine.js'), 'utf-8');

  assert.ok(indexHtml.includes('viewport-fit=cover'), 'index.html should include viewport-fit=cover for notched phones');

  for (const homeId of [
    'homepage-overlay',
    'btn-home',
    'btn-home-play',
    'btn-home-guide',
    'btn-home-white',
    'btn-home-black'
  ]) {
    assert.ok(appTsx.includes(`id="${homeId}"`), `Missing Homepage element #${homeId}`);
  }

  assert.ok(engineJs.includes('function computeResponsiveFov('), 'Engine should adapt FOV for portrait aspect ratios');
  assert.ok(stylesCss.includes('100dvh'), 'styles.css should use dynamic viewport height (100dvh)');
  assert.ok(stylesCss.includes('@media (max-width: 1024px)'), 'styles.css should include tablet/mobile breakpoint');
});

test('Gothic graveyard side-shelves and captured statue lifecycle are implemented outside board boundaries', () => {
  const engineJs = fs.readFileSync(path.join(ROOT, 'src/wizardChessEngine.js'), 'utf-8');

  for (const symbol of [
    'function buildGothicGraveyardShelves(',
    'function createGraveyardStatueMesh(',
    'function addCapturedStatueToGraveyard(',
    'function clearGraveyardStatues(',
    'function restoreGraveyardFromSnapshot(',
    'capturedGraveyard'
  ]) {
    assert.ok(engineJs.includes(symbol), `Missing Gothic graveyard symbol: ${symbol}`);
  }

  assert.ok(
    engineJs.includes('const shelfInnerX = 1.94;'),
    'Graveyard shelf should be positioned cleanly outside the chessboard & rune border (x >= 1.94)'
  );
});

test('AI-powered Hint button and 3D board move highlight engine are wired in App.tsx and wizardChessEngine.js', () => {
  const appTsx = fs.readFileSync(path.join(ROOT, 'src/App.tsx'), 'utf-8');
  const engineJs = fs.readFileSync(path.join(ROOT, 'src/wizardChessEngine.js'), 'utf-8');

  assert.ok(appTsx.includes('id="btn-hint"'), 'Missing Hint button #btn-hint in App.tsx');
  assert.ok(appTsx.includes('wizardchess:hint'), 'App.tsx should listen for wizardchess:hint updates');

  for (const symbol of [
    'function alphaBetaSearch(',
    'function chooseBestHintMove(',
    'function showBoardHint(',
    'function renderHintHighlightsOnBoard(',
    'function clearHintHighlight(',
    'requestHint: showBoardHint'
  ]) {
    assert.ok(engineJs.includes(symbol), `Missing AI hint symbol: ${symbol}`);
  }
});

test('Procedural Gothic ambient soundscape with wind chimes, stone echoes, and cathedral reverb is wired to HUD toggle', () => {
  const appTsx = fs.readFileSync(path.join(ROOT, 'src/App.tsx'), 'utf-8');
  const engineJs = fs.readFileSync(path.join(ROOT, 'src/wizardChessEngine.js'), 'utf-8');
  const audioJs = fs.readFileSync(path.join(ROOT, 'src/gothicAudioEngine.js'), 'utf-8');

  assert.ok(appTsx.includes('id="btn-sound"'), 'Missing HUD sound toggle button #btn-sound in App.tsx');
  assert.ok(appTsx.includes('wizardchess:sound'), 'App.tsx should listen for wizardchess:sound state updates');

  for (const symbol of [
    'export function createGothicAudioEngine(',
    'function createCathedralImpulseBuffer(',
    'createConvolver',
    'PIECE_MASS_PROFILE',
    'function triggerChimeNote(',
    'function scheduleNextWindChimeCluster(',
    'function triggerDistantStoneEcho(',
    'function scheduleNextStoneEcho(',
    'function playStoneThud(',
    'function playCastleDoubleThud(',
    'function playStoneContact(',
    'function playStoneShatter(',
    'function playDebrisClink(',
    'function playCheckmateBell('
  ]) {
    assert.ok(audioJs.includes(symbol), `Missing Gothic audio symbol: ${symbol}`);
  }

  for (const hook of [
    'createGothicAudioEngine()',
    'gothicAudio.playStoneSlide(',
    'gothicAudio.playStoneThud(',
    'gothicAudio.playCastleDoubleThud(',
    'gothicAudio.playStoneContact(',
    'gothicAudio.playStoneShatter(',
    'gothicAudio.playDebrisClink(',
    'gothicAudio.playCheckmateBell()',
    'toggleSound:'
  ]) {
    assert.ok(engineJs.includes(hook), `wizardChessEngine.js should wire sound hook: ${hook}`);
  }
});

test('Checkmate golden holy light beam particles and stained-glass shattering cascade are wired in checkmateVfx.js and wizardChessEngine.js', () => {
  const engineJs = fs.readFileSync(path.join(ROOT, 'src/wizardChessEngine.js'), 'utf-8');
  const vfxJs = fs.readFileSync(path.join(ROOT, 'src/checkmateVfx.js'), 'utf-8');
  const audioJs = fs.readFileSync(path.join(ROOT, 'src/gothicAudioEngine.js'), 'utf-8');

  for (const symbol of [
    'export function createCheckmateVfxManager(',
    'function createBeamMaterial(',
    'holyMotesPoints',
    'stainedGlassMaterials',
    'stainedGlassShards',
    'function startHolyBeam(',
    'function triggerShatterImpact(',
    'function spawnShardCluster('
  ]) {
    assert.ok(vfxJs.includes(symbol), `Missing Checkmate VFX symbol: ${symbol}`);
  }

  for (const hook of [
    'createCheckmateVfxManager(THREE, scene, BOARD_SURFACE_Y)',
    'checkmateVfx.startHolyBeam(',
    'checkmateVfx.triggerShatterImpact(',
    'checkmateVfx.update(',
    'checkmateVfx.clear()',
    'gothicAudio.playStainedGlassShatter('
  ]) {
    assert.ok(engineJs.includes(hook), `wizardChessEngine.js should wire Checkmate VFX hook: ${hook}`);
  }

  assert.ok(audioJs.includes('function playStainedGlassShatter('), 'Missing playStainedGlassShatter in gothicAudioEngine.js');
  assert.ok(audioJs.includes('function playGlassTinkle('), 'Missing playGlassTinkle in gothicAudioEngine.js');
});

test('Cathedral theme selector supports obsidian gothic, white marble, and blood-stone environments', async () => {
  const appTsx = fs.readFileSync(path.join(ROOT, 'src/App.tsx'), 'utf-8');
  const engineJs = fs.readFileSync(path.join(ROOT, 'src/wizardChessEngine.js'), 'utf-8');
  const { CATHEDRAL_THEMES, CATHEDRAL_THEME_MAP } = await import('../src/cathedralThemes.js');

  assert.deepEqual(
    CATHEDRAL_THEMES.map((t) => t.id),
    ['obsidian', 'marble', 'bloodstone']
  );
  for (const themeId of ['obsidian', 'marble', 'bloodstone']) {
    const t = CATHEDRAL_THEME_MAP[themeId];
    assert.ok(t, `Missing theme definition '${themeId}' in CATHEDRAL_THEME_MAP`);
    assert.ok(t.lightSquare?.baseColor && t.darkSquare?.baseColor, `Missing square colors for ${themeId}`);
    assert.ok(t.atmosphere && t.graveyard && t.stone, `Missing scene environment tokens for ${themeId}`);
  }

  assert.ok(appTsx.includes('CATHEDRAL_THEMES.map('), 'App.tsx should render options from CATHEDRAL_THEMES');
  assert.ok(appTsx.includes('btn-home-theme-${theme.id}'), 'Missing Homepage theme button template');
  assert.ok(appTsx.includes('btn-theme-${theme.id}'), 'Missing HUD theme button template');
  assert.ok(appTsx.includes('id="theme-selector"'), 'Missing HUD theme selector container #theme-selector in App.tsx');
  assert.ok(appTsx.includes('wizardchess:theme'), 'App.tsx should listen for wizardchess:theme updates');

  for (const symbol of [
    'function setCathedralTheme(',
    'function getThemeTextures(',
    'setCathedralTheme:',
    'getCathedralTheme:',
    'CATHEDRAL_THEMES'
  ]) {
    assert.ok(engineJs.includes(symbol), `wizardChessEngine.js missing theme symbol: ${symbol}`);
  }
});

test('Cinematic slow-motion time scaling and orbital camera pan are wired for melee captures', () => {
  const engineJs = fs.readFileSync(path.join(ROOT, 'src/wizardChessEngine.js'), 'utf-8');

  for (const symbol of [
    'const cinematicSlowMoState',
    'function resetCinematicSlowMo(',
    'function evalSlowMoPanPos(',
    'function scorePanSweepDirection(',
    'function computeCombatSlowMoScale(',
    'PAN_SWEEP_RAD',
    'slowMotionState:',
    'const simDt = dt * combatTimeScale;'
  ]) {
    assert.ok(engineJs.includes(symbol), `wizardChessEngine.js missing slow-motion pan symbol: ${symbol}`);
  }

  assert.ok(
    engineJs.includes('mixer.update(simDt)') && engineJs.includes('d.vel.y -= 9.8 * simDt'),
    'Both piece animation mixers and shatter debris physics should step by simDt during slow-motion'
  );
});

test('Glowing gothic algebraic file (a-h) and rank (1-8) border markers are mounted on the chessboard altar', async () => {
  const engineJs = fs.readFileSync(path.join(ROOT, 'src/wizardChessEngine.js'), 'utf-8');
  const themesJs = fs.readFileSync(path.join(ROOT, 'src/cathedralThemes.js'), 'utf-8');
  const { CATHEDRAL_THEMES } = await import('../src/cathedralThemes.js');

  assert.ok(themesJs.includes('export function createGothicCoordinateTexture('), 'Missing createGothicCoordinateTexture export');
  for (const theme of CATHEDRAL_THEMES) {
    assert.ok(theme.coordMarker && typeof theme.coordMarker.emissive === 'number', `Theme ${theme.id} missing coordMarker glow palette`);
  }

  for (const symbol of [
    'Board_Gothic_Coord_Markers',
    'function buildGothicBoardCoordMarkers(',
    "['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h']",
    "['8', '7', '6', '5', '4', '3', '2', '1']",
    'coordMarkersCount: boardCoordMarkers.length'
  ]) {
    assert.ok(engineJs.includes(symbol), `wizardChessEngine.js missing coordinate marker symbol: ${symbol}`);
  }
});


