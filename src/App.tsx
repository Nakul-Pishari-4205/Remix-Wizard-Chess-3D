import { useEffect, useMemo, useRef, useState } from 'react';
import { initWizardChess } from './wizardChessEngine.js';
import { CATHEDRAL_THEMES, getSavedThemeId } from './cathedralThemes.js';

interface MoveEntry {
  ply: number;
  moveNumber: number;
  color: 'w' | 'b';
  pieceType: string;
  san: string;
  capture: boolean;
  inCheck: boolean;
  isCheckmate: boolean;
}

interface PairedTurn {
  moveNumber: number;
  white?: MoveEntry;
  black?: MoveEntry;
}

interface HistoryEventDetail {
  moves?: MoveEntry[];
  currentTurn?: 'w' | 'b';
  playerColor?: 'w' | 'b';
  gameOver?: boolean;
  isAnimatingMove?: boolean;
  assetsReady?: boolean;
  resetEpoch?: number;
}

interface HintEventDetail {
  active?: boolean;
  fromSq?: string;
  toSq?: string;
  san?: string;
  pieceType?: string;
  capture?: boolean;
}

interface SoundEventDetail {
  enabled?: boolean;
  unlocked?: boolean;
  contextState?: string;
}

interface ThemeEventDetail {
  themeId?: string;
  themeName?: string;
}

const TIME_CONTROL_OPTIONS = [
  { label: '5 min', minutes: 5 },
  { label: '10 min', minutes: 10 },
  { label: '15 min', minutes: 15 },
  { label: 'Untimed', minutes: 0 }
] as const;

function formatClockTime(ms: number, isUntimed: boolean): string {
  if (isUntimed) return '∞';
  const clamped = Math.max(0, ms);
  if (clamped < 60_000) {
    const secs = Math.floor(clamped / 1000);
    const tenths = Math.floor((clamped % 1000) / 100);
    return `0:${String(secs).padStart(2, '0')}.${tenths}`;
  }
  const totalSeconds = Math.ceil(clamped / 1000);
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export default function App() {
  const initializedRef = useRef(false);
  const ledgerScrollRef = useRef<HTMLDivElement | null>(null);
  const lastResetEpochRef = useRef<number>(0);
  const timeoutTriggeredRef = useRef<boolean>(false);
  const timeControlMinutesRef = useRef<number>(10);

  const [homepageOpen, setHomepageOpen] = useState(true);
  const [hasStartedMatch, setHasStartedMatch] = useState(false);
  const [homeSide, setHomeSide] = useState<'w' | 'b'>('w');
  const [timeControlMinutes, setTimeControlMinutes] = useState<number>(10);

  const [mobileSheetOpen, setMobileSheetOpen] = useState(false);
  const [howToPlayOpen, setHowToPlayOpen] = useState(false);
  const [ledgerCollapsed, setLedgerCollapsed] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth <= 1024 : false
  );
  const [moveHistory, setMoveHistory] = useState<MoveEntry[]>([]);
  const [copiedPgn, setCopiedPgn] = useState(false);

  const [currentTurn, setCurrentTurn] = useState<'w' | 'b'>('w');
  const [gameOver, setGameOver] = useState(false);
  const [isAnimatingMove, setIsAnimatingMove] = useState(false);
  const [assetsReady, setAssetsReady] = useState(false);
  const [clockPaused, setClockPaused] = useState(false);
  const [whiteTimeMs, setWhiteTimeMs] = useState(10 * 60 * 1000);
  const [blackTimeMs, setBlackTimeMs] = useState(10 * 60 * 1000);
  const [activeHint, setActiveHint] = useState<HintEventDetail | null>(null);
  const [soundEnabled, setSoundEnabled] = useState(() => {
    try {
      return typeof window !== 'undefined' && window.localStorage?.getItem('wizard_chess_sound_enabled') !== 'false';
    } catch {
      return true;
    }
  });
  const [cathedralTheme, setCathedralTheme] = useState<string>(() => getSavedThemeId());

  useEffect(() => {
    timeControlMinutesRef.current = timeControlMinutes;
  }, [timeControlMinutes]);

  useEffect(() => {
    const handleHistoryEvent = (e: Event) => {
      const custom = e as CustomEvent<HistoryEventDetail>;
      const detail = custom.detail;
      if (!detail) return;
      if (Array.isArray(detail.moves)) {
        setMoveHistory(detail.moves);
      }
      if (detail.currentTurn === 'w' || detail.currentTurn === 'b') {
        setCurrentTurn(detail.currentTurn);
      }
      if (detail.playerColor === 'w' || detail.playerColor === 'b') {
        setHomeSide(detail.playerColor);
      }
      if (typeof detail.gameOver === 'boolean') {
        setGameOver(detail.gameOver);
      }
      if (typeof detail.isAnimatingMove === 'boolean') {
        setIsAnimatingMove(detail.isAnimatingMove);
      }
      if (typeof detail.assetsReady === 'boolean') {
        setAssetsReady(detail.assetsReady);
      }
      if (typeof detail.resetEpoch === 'number' && detail.resetEpoch !== lastResetEpochRef.current) {
        lastResetEpochRef.current = detail.resetEpoch;
        timeoutTriggeredRef.current = false;
        const freshMs = Math.max(0, timeControlMinutesRef.current) * 60 * 1000;
        setWhiteTimeMs(freshMs);
        setBlackTimeMs(freshMs);
        setClockPaused(false);
      }
    };
    const handleHintEvent = (e: Event) => {
      const custom = e as CustomEvent<HintEventDetail>;
      const detail = custom.detail;
      if (detail && detail.active && detail.san) {
        setActiveHint(detail);
      } else {
        setActiveHint(null);
      }
    };
    const handleSoundEvent = (e: Event) => {
      const custom = e as CustomEvent<SoundEventDetail>;
      if (typeof custom.detail?.enabled === 'boolean') {
        setSoundEnabled(custom.detail.enabled);
      }
    };
    const handleThemeEvent = (e: Event) => {
      const custom = e as CustomEvent<ThemeEventDetail>;
      if (typeof custom.detail?.themeId === 'string') {
        setCathedralTheme(custom.detail.themeId);
      }
    };
    window.addEventListener('wizardchess:history', handleHistoryEvent);
    window.addEventListener('wizardchess:hint', handleHintEvent);
    window.addEventListener('wizardchess:sound', handleSoundEvent);
    window.addEventListener('wizardchess:theme', handleThemeEvent);
    return () => {
      window.removeEventListener('wizardchess:history', handleHistoryEvent);
      window.removeEventListener('wizardchess:hint', handleHintEvent);
      window.removeEventListener('wizardchess:sound', handleSoundEvent);
      window.removeEventListener('wizardchess:theme', handleThemeEvent);
    };
  }, []);

  useEffect(() => {
    if (initializedRef.current) return;
    initializedRef.current = true;
    initWizardChess();
  }, []);

  useEffect(() => {
    if (
      !assetsReady ||
      gameOver ||
      isAnimatingMove ||
      clockPaused ||
      howToPlayOpen ||
      homepageOpen ||
      timeControlMinutes === 0
    ) {
      return;
    }

    let lastTick = performance.now();
    const intervalId = window.setInterval(() => {
      const now = performance.now();
      const delta = Math.min(500, Math.max(0, now - lastTick));
      lastTick = now;

      if (currentTurn === 'w') {
        setWhiteTimeMs((prev) => {
          const next = Math.max(0, prev - delta);
          if (next === 0 && !timeoutTriggeredRef.current) {
            timeoutTriggeredRef.current = true;
            const win = window as unknown as { wizardChess?: { triggerTimeout?: (c: 'w' | 'b') => void } };
            window.setTimeout(() => win.wizardChess?.triggerTimeout?.('w'), 0);
          }
          return next;
        });
      } else {
        setBlackTimeMs((prev) => {
          const next = Math.max(0, prev - delta);
          if (next === 0 && !timeoutTriggeredRef.current) {
            timeoutTriggeredRef.current = true;
            const win = window as unknown as { wizardChess?: { triggerTimeout?: (c: 'w' | 'b') => void } };
            window.setTimeout(() => win.wizardChess?.triggerTimeout?.('b'), 0);
          }
          return next;
        });
      }
    }, 100);

    return () => {
      window.clearInterval(intervalId);
    };
  }, [assetsReady, gameOver, isAnimatingMove, clockPaused, howToPlayOpen, homepageOpen, timeControlMinutes, currentTurn]);

  useEffect(() => {
    document.body.classList.toggle('modal-open', howToPlayOpen || homepageOpen);
    document.body.classList.toggle('homepage-active', homepageOpen);
    return () => {
      document.body.classList.remove('modal-open');
      document.body.classList.remove('homepage-active');
    };
  }, [howToPlayOpen, homepageOpen]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setMobileSheetOpen(false);
        if (howToPlayOpen) {
          setHowToPlayOpen(false);
        } else if (homepageOpen && hasStartedMatch) {
          setHomepageOpen(false);
        }
      }
    };
    const handleResize = () => {
      if (window.innerWidth > 1024) {
        setMobileSheetOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('resize', handleResize);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('resize', handleResize);
    };
  }, [howToPlayOpen, homepageOpen, hasStartedMatch]);

  useEffect(() => {
    if (!ledgerCollapsed && ledgerScrollRef.current) {
      ledgerScrollRef.current.scrollTop = ledgerScrollRef.current.scrollHeight;
    }
  }, [moveHistory.length, ledgerCollapsed]);

  const pairedTurns = useMemo<PairedTurn[]>(() => {
    const rows: PairedTurn[] = [];
    for (let i = 0; i < moveHistory.length; i += 2) {
      const white = moveHistory[i];
      const black = moveHistory[i + 1];
      rows.push({
        moveNumber: Math.floor(i / 2) + 1,
        white,
        black
      });
    }
    return rows;
  }, [moveHistory]);

  const handleCopyPgn = () => {
    if (pairedTurns.length === 0) return;
    const pgnText = pairedTurns
      .map((row) => `${row.moveNumber}. ${row.white?.san || ''}${row.black ? ` ${row.black.san}` : ''}`)
      .join(' ');
    navigator.clipboard?.writeText(pgnText).catch(() => {});
    setCopiedPgn(true);
    window.setTimeout(() => setCopiedPgn(false), 1600);
  };

  const handleRestoreUI = () => {
    const win = window as unknown as { wizardChess?: { toggleUI?: (force?: boolean) => void } };
    if (win.wizardChess?.toggleUI) {
      win.wizardChess.toggleUI(false);
    } else {
      document.body.classList.remove('cinematic-ui-hidden');
      const btnHide = document.getElementById('btn-hide-ui');
      if (btnHide) btnHide.textContent = 'Hide UI [H]';
    }
  };

  const handleSelectTheme = (themeId: string) => {
    setCathedralTheme(themeId);
    const win = window as unknown as {
      wizardChess?: {
        setCathedralTheme?: (id: string) => void;
      };
    };
    win.wizardChess?.setCathedralTheme?.(themeId);
  };

  const handleStartFromHome = (selectedSide: 'w' | 'b', minutes: number) => {
    timeControlMinutesRef.current = minutes;
    setTimeControlMinutes(minutes);
    const freshMs = Math.max(0, minutes) * 60 * 1000;
    timeoutTriggeredRef.current = false;
    setWhiteTimeMs(freshMs);
    setBlackTimeMs(freshMs);
    setClockPaused(false);

    const win = window as unknown as {
      wizardChess?: {
        setSinglePlayerSide?: (c: 'w' | 'b') => void;
        resetChessBoard?: (o?: boolean) => void;
        unlockSound?: () => void;
        setCathedralTheme?: (id: string) => void;
      };
    };
    win.wizardChess?.unlockSound?.();
    win.wizardChess?.setCathedralTheme?.(cathedralTheme);
    if (win.wizardChess?.setSinglePlayerSide) {
      win.wizardChess.setSinglePlayerSide(selectedSide);
    } else if (win.wizardChess?.resetChessBoard) {
      win.wizardChess.resetChessBoard(true);
    }

    setHasStartedMatch(true);
    setHomepageOpen(false);
  };

  const isUntimed = timeControlMinutes === 0;

  return (
    <>
      <div id="loading-overlay">
        <div className="loader-title">Wizard Chess</div>
        <div className="loader-bar-wrap">
          <div className="loader-bar" id="loader-bar"></div>
        </div>
        <div id="loader-text">Summoning Sanctum Architecture &amp; Sculpted Pieces...</div>
        <div className="creator-credit loader-credit">Created by Pishari Nakul</div>
      </div>

      <div id="canvas-container"></div>

      {/* Homepage Gateway Overlay */}
      {homepageOpen && (
        <main id="homepage-overlay" className="homepage-overlay" aria-label="Wizard Chess Homepage">
          <div className="homepage-card">
            <div className="homepage-crest" aria-hidden="true">♔</div>
            <div className="homepage-kicker">3D Gothic Cathedral Chess</div>
            <h1 className="homepage-title">Wizard Chess</h1>
            <p className="homepage-subtitle">
              Command sculpted stone armies across an obsidian cathedral altar with melee captures,
              stone shatter physics, classical clocks, and live algebraic notation.
            </p>

            <div className="homepage-setup">
              <div className="homepage-option-group">
                <span className="homepage-option-label">Choose Side</span>
                <div className="homepage-segmented" role="group" aria-label="Choose starting side">
                  <button
                    type="button"
                    id="btn-home-white"
                    className={`homepage-seg-btn ${homeSide === 'w' ? 'active' : ''}`}
                    onClick={() => setHomeSide('w')}
                  >
                    Play as White
                  </button>
                  <button
                    type="button"
                    id="btn-home-black"
                    className={`homepage-seg-btn ${homeSide === 'b' ? 'active' : ''}`}
                    onClick={() => setHomeSide('b')}
                  >
                    Play as Black
                  </button>
                </div>
              </div>

              <div className="homepage-option-group">
                <span className="homepage-option-label">Time Control</span>
                <div className="homepage-segmented" role="group" aria-label="Choose chess clock time control">
                  {TIME_CONTROL_OPTIONS.map((opt) => (
                    <button
                      key={opt.minutes}
                      type="button"
                      id={`btn-home-time-${opt.minutes}`}
                      className={`homepage-seg-btn ${timeControlMinutes === opt.minutes ? 'active' : ''}`}
                      onClick={() => {
                        setTimeControlMinutes(opt.minutes);
                        timeControlMinutesRef.current = opt.minutes;
                        if (!hasStartedMatch) {
                          const freshMs = opt.minutes * 60 * 1000;
                          setWhiteTimeMs(freshMs);
                          setBlackTimeMs(freshMs);
                        }
                      }}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="homepage-option-group homepage-option-wide">
                <span className="homepage-option-label">Cathedral Environment</span>
                <div className="homepage-segmented" role="group" aria-label="Choose cathedral and board theme">
                  {CATHEDRAL_THEMES.map((theme) => (
                    <button
                      key={theme.id}
                      type="button"
                      id={`btn-home-theme-${theme.id}`}
                      aria-pressed={cathedralTheme === theme.id}
                      className={`homepage-seg-btn homepage-theme-btn ${cathedralTheme === theme.id ? 'active' : ''}`}
                      onClick={() => handleSelectTheme(theme.id)}
                    >
                      <span
                        className="theme-swatch"
                        style={{
                          background: `linear-gradient(135deg, ${theme.swatchLight} 50%, ${theme.swatchDark} 50%)`,
                          borderColor: theme.swatchAccent
                        }}
                        aria-hidden="true"
                      />
                      <span>{theme.name}</span>
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="homepage-actions">
              {hasStartedMatch && (
                <button
                  type="button"
                  id="btn-home-resume"
                  className="homepage-cta primary"
                  onClick={() => setHomepageOpen(false)}
                >
                  Resume Match
                </button>
              )}
              <button
                type="button"
                id="btn-home-play"
                className={`homepage-cta ${hasStartedMatch ? 'secondary' : 'primary'}`}
                onClick={() => handleStartFromHome(homeSide, timeControlMinutes)}
              >
                {hasStartedMatch ? 'Start New Match' : 'Play Match'}
              </button>
              <button
                type="button"
                id="btn-home-guide"
                className="homepage-cta secondary"
                onClick={() => setHowToPlayOpen(true)}
              >
                How to Play
              </button>
            </div>

            <div className="homepage-features">
              <div className="homepage-feature">
                <div className="homepage-feature-title">Sculpted Stone Combat</div>
                <div className="homepage-feature-desc">Full chess rules with castling, promotion, melee strikes, and stone shatter debris.</div>
              </div>
              <div className="homepage-feature">
                <div className="homepage-feature-title">Gothic Clock &amp; Ledger</div>
                <div className="homepage-feature-desc">Dual turn timers paired with a collapsible Standard Algebraic Notation ledger.</div>
              </div>
              <div className="homepage-feature">
                <div className="homepage-feature-title">Any-Device Controls</div>
                <div className="homepage-feature-desc">Responsive touch, trackpad, mouse orbit, and camera presets tuned for phone, tablet, and desktop.</div>
              </div>
            </div>

            <div className="homepage-footer">
              <div className="creator-credit homepage-credit">Created by Pishari Nakul</div>
            </div>
          </div>
        </main>
      )}

      <button
        type="button"
        className="hud-btn mobile-only-restore-ui"
        id="btn-mobile-show-ui"
        onClick={handleRestoreUI}
        title="Show HUD Controls"
      >
        Show UI
      </button>

      <div id="hud-top">
        <div className="hud-group" id="hud-left">
          <div className="brand-pill">
            <span className="brand-title">Wizard Chess</span>
          </div>
          <div className="status-pill" id="status-pill">
            <span className="turn-dot" id="turn-dot"></span>
            <span id="turn-text">White to Move</span>
            <span className="mode-badge" id="mode-badge">Playing as White</span>
          </div>
        </div>

        {/* Classical Gothic Dual Chess Clock */}
        <div
          id="chess-clock"
          className={`gothic-clock ${clockPaused ? 'is-paused' : ''} ${isUntimed ? 'is-untimed' : ''}`}
          role="timer"
          aria-label="Dual chess clock"
        >
          <div
            id="clock-white"
            className={`clock-dial clock-white ${
              !isUntimed && currentTurn === 'w' && !gameOver && !clockPaused ? 'active' : ''
            } ${!isUntimed && whiteTimeMs < 60_000 && whiteTimeMs > 0 ? 'low-time' : ''} ${
              !isUntimed && whiteTimeMs === 0 ? 'flagged' : ''
            }`}
            aria-label={isUntimed ? 'White clock untimed' : `White clock ${formatClockTime(whiteTimeMs, false)}`}
          >
            <span className="clock-crest" aria-hidden="true">♔</span>
            <span className="clock-readout">{formatClockTime(whiteTimeMs, isUntimed)}</span>
            {!isUntimed && whiteTimeMs === 0 && <span className="clock-flag">Flag</span>}
          </div>

          <button
            type="button"
            id="btn-clock-pause"
            className="clock-bridge-btn"
            onClick={() => setClockPaused((prev) => !prev)}
            disabled={gameOver || isUntimed}
            aria-pressed={clockPaused}
            aria-label={isUntimed ? 'Untimed match' : clockPaused ? 'Resume chess clock' : 'Pause chess clock'}
            title={isUntimed ? 'Untimed Match' : clockPaused ? 'Resume Clock' : 'Pause Clock'}
          >
            {clockPaused ? (
              <svg width="11" height="11" viewBox="0 0 12 12" fill="currentColor" aria-hidden="true">
                <path d="M3 2.2L9.8 6L3 9.8V2.2Z" />
              </svg>
            ) : (
              <svg width="11" height="11" viewBox="0 0 12 12" fill="currentColor" aria-hidden="true">
                <rect x="2.5" y="2.2" width="2.5" height="7.6" rx="0.6" />
                <rect x="7" y="2.2" width="2.5" height="7.6" rx="0.6" />
              </svg>
            )}
          </button>

          <div
            id="clock-black"
            className={`clock-dial clock-black ${
              !isUntimed && currentTurn === 'b' && !gameOver && !clockPaused ? 'active' : ''
            } ${!isUntimed && blackTimeMs < 60_000 && blackTimeMs > 0 ? 'low-time' : ''} ${
              !isUntimed && blackTimeMs === 0 ? 'flagged' : ''
            }`}
            aria-label={isUntimed ? 'Black clock untimed' : `Black clock ${formatClockTime(blackTimeMs, false)}`}
          >
            {!isUntimed && blackTimeMs === 0 && <span className="clock-flag">Flag</span>}
            <span className="clock-readout">{formatClockTime(blackTimeMs, isUntimed)}</span>
            <span className="clock-crest" aria-hidden="true">♚</span>
          </div>
        </div>

        <button
          type="button"
          className={`hud-btn mobile-controls-trigger ${mobileSheetOpen ? 'active' : ''}`}
          id="btn-mobile-controls"
          aria-expanded={mobileSheetOpen}
          aria-controls="hud-right"
          onClick={() => setMobileSheetOpen((prev) => !prev)}
        >
          {mobileSheetOpen ? 'Close' : 'Controls'}
        </button>

        <div
          className={`mobile-sheet-backdrop ${mobileSheetOpen ? 'open' : ''}`}
          onClick={(e) => {
            e.stopPropagation();
            setMobileSheetOpen(false);
          }}
          aria-hidden="true"
        ></div>

        <div
          className={`hud-group ${mobileSheetOpen ? 'mobile-sheet-open' : ''}`}
          id="hud-right"
        >
          <div
            className="mobile-sheet-handle-wrap"
            onClick={(e) => {
              e.stopPropagation();
              setMobileSheetOpen(false);
            }}
            aria-hidden="true"
          >
            <div className="mobile-sheet-handle"></div>
          </div>

          <div className="mobile-sheet-header">
            <span className="mobile-sheet-title">Controls</span>
            <button
              type="button"
              className="mobile-sheet-close"
              id="btn-mobile-sheet-close"
              onClick={(e) => {
                e.stopPropagation();
                setMobileSheetOpen(false);
              }}
              aria-label="Close Controls"
            >
              Close ✕
            </button>
          </div>

          <div className="mobile-sheet-section-label">Game Actions</div>

          <button
            type="button"
            className="hud-btn"
            id="btn-home"
            title="Open Homepage & Match Setup"
            onClick={() => {
              setMobileSheetOpen(false);
              setHomepageOpen(true);
            }}
          >
            Home
          </button>
          <button
            type="button"
            className={`hud-btn ${activeHint ? 'hint-active' : ''}`}
            id="btn-hint"
            title="Highlight the best available legal move on the 3D board (Shortcut: T)"
            disabled={gameOver || isAnimatingMove || !assetsReady}
            onClick={() => setMobileSheetOpen(false)}
          >
            Hint
          </button>
          <button
            className="hud-btn"
            id="btn-side-toggle"
            title="Switch between Playing as White and Playing as Black"
            onClick={() => setMobileSheetOpen(false)}
          >
            Play as Black
          </button>
          <button
            className="hud-btn"
            id="btn-ai-move"
            title="Let the AI make the next move immediately"
            onClick={() => setMobileSheetOpen(false)}
          >
            AI Move
          </button>
          <button
            className="hud-btn"
            id="btn-reset"
            title="Start a fresh game on the altar"
            onClick={() => setMobileSheetOpen(false)}
          >
            New Game
          </button>

          <div className="hud-divider" aria-hidden="true"></div>
          <div className="mobile-sheet-section-label">
            <span>Camera Views</span>
            <span className="mobile-sheet-section-sub">Tap active view to flip</span>
          </div>

          <button
            className="hud-btn active"
            id="btn-cam-player"
            title="Player Camera (Click again to flip White / Black view)"
          >
            Player Cam
          </button>
          <button
            className="hud-btn"
            id="btn-cam-top"
            title="Overhead Board View (Click again to flip White / Black orientation)"
          >
            Overhead
          </button>
          <button
            className="hud-btn"
            id="btn-cam-side"
            title="Side Profile View (Click again to switch East / West side)"
          >
            Side
          </button>
          <button
            className="hud-btn"
            id="btn-cam-wide"
            title="Wide Cathedral View (Click again to switch North Rose / South Narthex)"
          >
            Cathedral
          </button>

          <div className="hud-divider" aria-hidden="true"></div>
          <div className="mobile-sheet-section-label">
            <span>Cathedral Theme</span>
            <span className="mobile-sheet-section-sub">Switch board &amp; sanctum</span>
          </div>

          <div
            id="theme-selector"
            className="theme-selector-group"
            role="group"
            aria-label="Cathedral environment theme"
          >
            {CATHEDRAL_THEMES.map((theme) => (
              <button
                key={theme.id}
                type="button"
                id={`btn-theme-${theme.id}`}
                aria-pressed={cathedralTheme === theme.id}
                className={`theme-pill-btn ${cathedralTheme === theme.id ? 'active' : ''}`}
                title={`Switch environment to ${theme.name}`}
                onClick={() => handleSelectTheme(theme.id)}
              >
                <span
                  className="theme-swatch"
                  style={{
                    background: `linear-gradient(135deg, ${theme.swatchLight} 50%, ${theme.swatchDark} 50%)`,
                    borderColor: theme.swatchAccent
                  }}
                  aria-hidden="true"
                />
                <span className="theme-pill-label">{theme.shortName}</span>
              </button>
            ))}
          </div>

          <div className="hud-divider" aria-hidden="true"></div>
          <div className="mobile-sheet-section-label">Display &amp; Guide</div>

          <button
            type="button"
            className={`hud-btn ${soundEnabled ? 'active' : ''}`}
            id="btn-sound"
            aria-pressed={soundEnabled}
            title="Toggle Gothic Cathedral ambient soundscape, wind chimes & reverb (Shortcut: M)"
          >
            <svg width="13" height="13" viewBox="0 0 16 16" fill="none" aria-hidden="true">
              <path
                d="M2.5 6.2H5.2L9 3.1V12.9L5.2 9.8H2.5V6.2Z"
                stroke="currentColor"
                strokeWidth="1.4"
                strokeLinejoin="round"
              />
              {soundEnabled ? (
                <path
                  d="M11.4 5.2C12.3 6.1 12.8 7 12.8 8C12.8 9 12.3 9.9 11.4 10.8M13.3 3.4C14.7 4.7 15.4 6.2 15.4 8C15.4 9.8 14.7 11.3 13.3 12.6"
                  stroke="currentColor"
                  strokeWidth="1.4"
                  strokeLinecap="round"
                />
              ) : (
                <path
                  d="M11.4 5.8L14.6 10.2M14.6 5.8L11.4 10.2"
                  stroke="currentColor"
                  strokeWidth="1.4"
                  strokeLinecap="round"
                />
              )}
            </svg>
            <span>{soundEnabled ? 'Sound On' : 'Sound Off'}</span>
          </button>

          <button
            type="button"
            className={`hud-btn ${howToPlayOpen ? 'active' : ''}`}
            id="btn-how-to-play"
            title="Rules, board indicators, and camera controls"
            onClick={() => {
              setMobileSheetOpen(false);
              setHowToPlayOpen(true);
            }}
          >
            How to Play
          </button>

          <button
            className="hud-btn"
            id="btn-hide-ui"
            title="Toggle HUD visibility (Shortcut: H)"
            onClick={() => setMobileSheetOpen(false)}
          >
            Hide UI [H]
          </button>

          <div className="mobile-sheet-hint">
            <strong>Touch:</strong> Tap Piece to Move &nbsp;•&nbsp; 1-Finger Drag: Orbit &nbsp;•&nbsp; 2-Finger Drag: Pan &nbsp;•&nbsp; Pinch: Zoom
          </div>
          <div className="creator-credit mobile-sheet-credit">Created by Pishari Nakul</div>
        </div>
      </div>

      {/* Collapsible Algebraic Move History Ledger */}
      <aside
        id="move-ledger"
        className={`move-ledger ${ledgerCollapsed ? 'collapsed' : ''}`}
        aria-label="Move history ledger"
      >
        <div className="move-ledger-header">
          <button
            type="button"
            className="move-ledger-toggle"
            id="btn-ledger-toggle"
            aria-expanded={!ledgerCollapsed}
            aria-controls="move-ledger-body"
            onClick={() => setLedgerCollapsed((prev) => !prev)}
          >
            <span className="move-ledger-title-group">
              <span className="move-ledger-title">Move Ledger</span>
              <span className="move-ledger-meta" aria-label={`${moveHistory.length} moves played`}>
                {moveHistory.length === 1 ? '1 ply' : `${moveHistory.length} plies`}
              </span>
            </span>
            <svg
              className="move-ledger-chevron"
              width="14"
              height="14"
              viewBox="0 0 16 16"
              fill="none"
              aria-hidden="true"
            >
              <path
                d="M4 6L8 10L12 6"
                stroke="currentColor"
                strokeWidth="1.75"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </button>

          {!ledgerCollapsed && moveHistory.length > 0 && (
            <button
              type="button"
              className="move-ledger-copy"
              id="btn-ledger-copy"
              onClick={handleCopyPgn}
              title="Copy algebraic notation to clipboard"
            >
              {copiedPgn ? 'Copied' : 'Copy'}
            </button>
          )}
        </div>

        {!ledgerCollapsed && (
          <div className="move-ledger-body" id="move-ledger-body">
            {pairedTurns.length === 0 ? (
              <div className="move-ledger-empty" id="move-ledger-empty">
                No moves played yet. Select a White piece to begin.
              </div>
            ) : (
              <div className="move-ledger-table-wrap" ref={ledgerScrollRef}>
                <div className="move-ledger-columns" aria-hidden="true">
                  <span>#</span>
                  <span>White</span>
                  <span>Black</span>
                </div>
                <ol className="move-ledger-list">
                  {pairedTurns.map((row) => {
                    const lastPly = moveHistory.length;
                    const isWhiteLatest = row.white?.ply === lastPly;
                    const isBlackLatest = row.black?.ply === lastPly;
                    return (
                      <li
                        key={row.moveNumber}
                        className={`move-ledger-row ${isWhiteLatest || isBlackLatest ? 'latest-turn' : ''}`}
                      >
                        <span className="move-num">{row.moveNumber}.</span>
                        <span className={`move-san ${isWhiteLatest ? 'latest-ply' : ''}`}>
                          {row.white?.san || ''}
                        </span>
                        <span className={`move-san ${isBlackLatest ? 'latest-ply' : ''} ${!row.black ? 'pending' : ''}`}>
                          {row.black ? row.black.san : '—'}
                        </span>
                      </li>
                    );
                  })}
                </ol>
              </div>
            )}
            <div className="creator-credit ledger-credit">Created by Pishari Nakul</div>
          </div>
        )}
      </aside>

      {activeHint && (
        <div id="hint-banner" className="hint-banner" role="status" aria-live="polite">
          <span className="hint-banner-label">Best Move</span>
          <span className="hint-banner-san">{activeHint.san}</span>
          {activeHint.fromSq && activeHint.toSq && (
            <span className="hint-banner-route">
              {activeHint.fromSq} → {activeHint.toSq}
            </span>
          )}
          <button
            type="button"
            id="btn-hint-dismiss"
            className="hint-banner-close"
            onClick={() => {
              const win = window as unknown as { wizardChess?: { clearHint?: () => void } };
              win.wizardChess?.clearHint?.();
            }}
            aria-label="Clear move hint"
          >
            ✕
          </button>
        </div>
      )}

      <div id="hud-bottom">
        <div className="hint-pill" id="controls-hint">
          <strong>Controls:</strong> Click Piece to Move &nbsp;•&nbsp; Left-Drag: Orbit &nbsp;•&nbsp; Right-Drag: Pan &nbsp;•&nbsp; Scroll: Zoom &nbsp;•&nbsp; T: Hint &nbsp;•&nbsp; M: Sound &nbsp;•&nbsp; H: Hide UI
        </div>
        <div className="hud-bottom-right">
          <div className="captured-pill" id="captured-tray"></div>
          <div className="creator-credit hud-bottom-credit">Created by Pishari Nakul</div>
        </div>
      </div>

      {/* How to Play Modal */}
      {howToPlayOpen && (
        <div
          id="how-to-play-overlay"
          className="guide-overlay"
          role="dialog"
          aria-modal="true"
          aria-labelledby="how-to-play-title"
          onClick={() => setHowToPlayOpen(false)}
        >
          <div className="guide-modal" onClick={(e) => e.stopPropagation()}>
            <div className="guide-header">
              <div>
                <div className="guide-kicker">Sanctum Rules &amp; Controls</div>
                <h2 className="guide-title" id="how-to-play-title">How to Play</h2>
              </div>
              <button
                type="button"
                className="guide-close-btn"
                id="btn-close-how-to-play"
                onClick={() => setHowToPlayOpen(false)}
                aria-label="Close How to Play"
              >
                Close ✕
              </button>
            </div>

            <div className="guide-rule"></div>

            <div className="guide-grid">
              <section className="guide-section">
                <h3>Moving &amp; Capturing</h3>
                <ul>
                  <li>Click or tap any piece of your active color to reveal legal squares.</li>
                  <li>Blue markers show open destinations; crimson rings mark captures.</li>
                  <li>Attacking pieces march into melee range and shatter defeated statues, whose memorials then rise onto the flanking Gothic graveyard side-shelves.</li>
                  <li>Use <strong>Hint</strong> (or press <code>T</code>) to highlight the strongest legal move on the 3D board, <strong>AI Move</strong> to let the AI play, or <strong>Play as Black / White</strong> to switch sides.</li>
                </ul>
              </section>

              <section className="guide-section">
                <h3>Chess Rules</h3>
                <ul>
                  <li><strong>Check &amp; Checkmate:</strong> Moves that leave your King in check are prevented. Checkmate topples the defeated King.</li>
                  <li><strong>Castling:</strong> Select your unmoved King and click two squares toward an unmoved Rook (<code>O-O</code> / <code>O-O-O</code>) when the path is clear and safe.</li>
                  <li><strong>Promotion:</strong> Pawns reaching the far rank automatically promote to a Queen (<code>=Q</code>).</li>
                  <li><strong>Dual Clock &amp; Ledger:</strong> Choose your time control on the Homepage; clocks pause during animations and can be paused from the top bar.</li>
                </ul>
              </section>

              <section className="guide-section">
                <h3>Desktop &amp; MacBook</h3>
                <ul>
                  <li><strong>Left-Drag:</strong> Orbit around the altar</li>
                  <li><strong>Right-Drag:</strong> Pan across the cathedral</li>
                  <li><strong>Scroll / Pinch Trackpad:</strong> Zoom in or out</li>
                  <li><strong>Shift + Drag:</strong> Lock orbit or pan to one axis</li>
                  <li><strong>WASD + R/F:</strong> Fly camera &nbsp;·&nbsp; <strong>Arrows:</strong> Look &nbsp;·&nbsp; <strong>M:</strong> Sound &nbsp;·&nbsp; <strong>H:</strong> Hide HUD</li>
                  <li><strong>Cathedral Themes:</strong> Switch live between Obsidian Gothic, White Marble, and Blood-Stone.</li>
                </ul>
              </section>

              <section className="guide-section">
                <h3>Phone &amp; Tablet Touch</h3>
                <ul>
                  <li><strong>Tap Piece &amp; Square:</strong> Select and move pieces</li>
                  <li><strong>1-Finger Drag:</strong> Orbit around the chessboard</li>
                  <li><strong>2-Finger Drag:</strong> Pan across the sanctum</li>
                  <li><strong>Pinch:</strong> Zoom in or out</li>
                  <li><strong>Presets:</strong> Tap <em>Controls</em> on mobile/tablet for views, side switching, and game reset.</li>
                </ul>
              </section>
            </div>

            <div className="guide-footer">
              <span className="creator-credit guide-credit">Created by Pishari Nakul</span>
              <button
                type="button"
                className="checkmate-btn"
                id="btn-how-to-play-done"
                onClick={() => setHowToPlayOpen(false)}
              >
                {homepageOpen ? 'Back to Homepage' : 'Back to Board'}
              </button>
            </div>
          </div>
        </div>
      )}

      <div id="checkmate-overlay" role="status" aria-live="polite">
        <div className="checkmate-banner">
          <div className="checkmate-ornament">✦ &nbsp; Sanctum Judgment &nbsp; ✦</div>
          <div className="checkmate-crown" id="checkmate-crown">♔</div>
          <div className="checkmate-title" id="checkmate-title">Checkmate</div>
          <div className="checkmate-rule"></div>
          <div className="checkmate-subtitle" id="checkmate-subtitle">
            White Triumphs • The Black King Has Fallen
          </div>
          <div className="checkmate-actions">
            <button className="checkmate-btn" id="btn-checkmate-replay">
              Replay King Fall
            </button>
            <button className="checkmate-btn" id="btn-checkmate-newgame">
              New Game
            </button>
            <button className="checkmate-btn secondary" id="btn-checkmate-dismiss">
              Dismiss
            </button>
          </div>
          <div className="creator-credit checkmate-credit">Created by Pishari Nakul</div>
        </div>
      </div>
    </>
  );
}


