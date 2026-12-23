import React, { useEffect, useMemo, useRef, useState } from 'react';

// ============================================================================
// Konstanten & Konfiguration (unveränderte localStorage-Keys & Formeln)
// ============================================================================

const STORAGE_KEY = 'alcvault_widmark_basic_v1';

const GENDER_CONFIG = {
  male: { label: 'Männlich', factor: 0.68, factorLabel: 'r = 0,68' },
  female: { label: 'Weiblich', factor: 0.55, factorLabel: 'r = 0,55' },
};

const QUICK_DRINKS = [
  { id: 'preset-beer', name: 'Bier', volumeMl: 500, abv: 5.0, sublabel: '0,5 L · 5,0 %' },
  { id: 'preset-wine', name: 'Wein', volumeMl: 200, abv: 12.0, sublabel: '0,2 L · 12,0 %' },
  { id: 'preset-shot', name: 'Shot', volumeMl: 40, abv: 40.0, sublabel: '4 cl · 40,0 %' },
  { id: 'preset-radler', name: 'Radler', volumeMl: 500, abv: 2.5, sublabel: '0,5 L · 2,5 %' },
];

// Ein-Klick-Party-Leiste (Drunk-Proof UX: große Touch-Ziele & klare Icons)
const PARTY_BAR_DRINKS = [
  { id: 'party-beer-500', name: 'Bier 0,5L', volumeMl: 500, abv: 5.0, sublabel: '5,0 % Vol.', icon: 'beerLarge' },
  { id: 'party-beer-330', name: 'Bier 0,33L', volumeMl: 330, abv: 5.0, sublabel: '5,0 % Vol.', icon: 'beerSmall' },
  { id: 'party-wine-200', name: 'Wein 0,2L', volumeMl: 200, abv: 12.0, sublabel: '12,0 % Vol.', icon: 'wine' },
  { id: 'party-shot-40', name: 'Shot 4cl', volumeMl: 40, abv: 40.0, sublabel: '40,0 % Vol.', icon: 'shot' },
  { id: 'party-longdrink', name: 'Longdrink', volumeMl: 250, abv: 9.5, sublabel: '9,5 % Vol.', icon: 'longdrink' },
];

const ELIMINATION_PRESETS = [
  { value: 0.1, label: '0,10' },
  { value: 0.125, label: '0,125' },
  { value: 0.15, label: '0,15' },
];

const FOCUS_RING_CLASS =
  'focus:outline-none focus:border-cyan-500/70 focus:ring-2 focus:ring-cyan-500/50';

const TACTILE_BTN_CLASS =
  'transition-all duration-200 active:scale-95 hover:border-cyan-500/50 hover:shadow-[0_0_16px_rgba(34,211,238,0.14)]';

// Eingebettetes Vault-CSS: Custom Scrollbars, Selection, Keyframes & No-Spinner-Fix
const VAULT_STYLES = `
  /* Custom Scrollbars (Firefox) */
  * {
    scrollbar-width: thin;
    scrollbar-color: rgba(6, 182, 212, 0.4) transparent;
  }

  /* Custom Scrollbars (WebKit) */
  ::-webkit-scrollbar {
    width: 6px;
    height: 6px;
  }
  ::-webkit-scrollbar-track {
    background: #020617;
  }
  ::-webkit-scrollbar-thumb {
    background: rgba(6, 182, 212, 0.4);
    border-radius: 9999px;
  }
  ::-webkit-scrollbar-thumb:hover {
    background: rgba(56, 189, 248, 0.8);
  }

  /* App-farbige Text-Markierung */
  ::selection {
    background: rgba(6, 182, 212, 0.35);
    color: #f0f9ff;
  }

  /* Native weiße Number-Spinner global ausblenden */
  input[type="number"] {
    -moz-appearance: textfield;
    appearance: textfield;
  }
  input[type="number"]::-webkit-outer-spin-button,
  input[type="number"]::-webkit-inner-spin-button {
    -webkit-appearance: none;
    margin: 0;
  }

  /* Range-Slider im Vault-Stil */
  .vault-slider {
    accent-color: #22d3ee;
  }
  .vault-slider::-webkit-slider-thumb {
    -webkit-appearance: none;
    appearance: none;
    width: 16px;
    height: 16px;
    border-radius: 9999px;
    background: #38bdf8;
    border: 2px solid #020617;
    box-shadow: 0 0 10px rgba(34, 211, 238, 0.45);
    cursor: pointer;
    transition: transform 0.15s ease, background-color 0.15s ease;
  }
  .vault-slider::-webkit-slider-thumb:hover {
    transform: scale(1.12);
    background: #67e8f9;
  }

  /* Sanfte Einblend- & Übergangs-Animationen (transform: none am Ende verhindert Stacking-Kontexte) */
  @keyframes vaultFadeIn {
    from {
      opacity: 0;
      transform: translateY(8px);
    }
    to {
      opacity: 1;
      transform: none;
    }
  }
  .vault-fade-in {
    animation: vaultFadeIn 0.36s cubic-bezier(0.22, 1, 0.36, 1) both;
  }

  @keyframes vaultItemEnter {
    from {
      opacity: 0;
      transform: translateY(-6px) scale(0.985);
    }
    to {
      opacity: 1;
      transform: none;
    }
  }
  .vault-item-enter {
    animation: vaultItemEnter 0.24s cubic-bezier(0.22, 1, 0.36, 1) both;
  }

  @keyframes vaultItemExit {
    from {
      opacity: 1;
      transform: scale(1);
    }
    to {
      opacity: 0;
      transform: translateX(14px) scale(0.97);
    }
  }
  .vault-item-exit {
    animation: vaultItemExit 0.22s ease-out forwards;
    pointer-events: none;
  }

  @keyframes vaultGlowAmber {
    0%, 100% {
      box-shadow: 0 0 0 0 rgba(251, 191, 36, 0.22);
    }
    50% {
      box-shadow: 0 0 14px 2px rgba(251, 191, 36, 0.32);
    }
  }
  .vault-glow-amber {
    animation: vaultGlowAmber 2.8s ease-in-out infinite;
  }

  @keyframes vaultGlowRose {
    0%, 100% {
      box-shadow: 0 0 0 0 rgba(244, 63, 94, 0.28);
    }
    50% {
      box-shadow: 0 0 16px 3px rgba(244, 63, 94, 0.42);
    }
  }
  .vault-glow-rose {
    animation: vaultGlowRose 2.2s ease-in-out infinite;
  }
`;

// ============================================================================
// Hilfsfunktionen & Guards gegen NaN / Division durch 0
// ============================================================================

/**
 * Parst Eingaben sicher in eine endliche Zahl (kompatibel mit deutschem Komma).
 */
function parseSafeNumber(value, fallback = 0) {
  if (typeof value === 'number') {
    return Number.isFinite(value) ? value : fallback;
  }
  if (typeof value === 'string') {
    const cleaned = value.trim().replace(',', '.');
    if (cleaned === '') return fallback;
    const parsed = Number(cleaned);
    return Number.isFinite(parsed) ? parsed : fallback;
  }
  return fallback;
}

/**
 * Formatiert eine Zahl im deutschen Zahlenformat mit fester Nachkommastellenanzahl.
 */
function formatDE(value, decimals = 2) {
  const safe = Number.isFinite(value) ? value : 0;
  return safe.toLocaleString('de-DE', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
}

/**
 * Formatiert Stunden als kompakte Dauer (z. B. "3 Std. 25 Min.").
 */
function formatDuration(hours) {
  if (!Number.isFinite(hours) || hours <= 0) return '0 Min.';
  const totalMinutes = Math.ceil(hours * 60);
  const h = Math.floor(totalMinutes / 60);
  const m = totalMinutes % 60;
  if (h === 0) return `${m} Min.`;
  if (m === 0) return `${h} Std.`;
  return `${h} Std. ${m} Min.`;
}

/**
 * Berechnet reinen Alkohol in Gramm: m = ml * (vol% / 100) * 0,8 * Anzahl.
 */
function calcPureAlcoholGrams(volumeMl, abv, count = 1) {
  const vol = Math.max(0, parseSafeNumber(volumeMl, 0));
  const pct = Math.min(100, Math.max(0, parseSafeNumber(abv, 0)));
  const qty = Math.max(0, parseSafeNumber(count, 0));
  return vol * (pct / 100) * 0.8 * qty;
}

/**
 * Liefert die 4-stufige Status-Ampel für den berechneten Promille-Richtwert.
 */
function getStatusConfig(bac) {
  const safeBac = Number.isFinite(bac) ? Math.max(0, bac) : 0;
  if (safeBac < 0.005) {
    return {
      label: '0,0 ‰ · Nüchtern',
      badgeClass: 'border-emerald-500/35 bg-emerald-500/10 text-emerald-300',
      dotClass: 'bg-emerald-400',
      valueClass: 'text-emerald-300',
      barClass: 'bg-emerald-400',
      pulseClass: '',
    };
  }
  if (safeBac < 0.3) {
    return {
      label: '< 0,3 ‰ · Niedrig',
      badgeClass: 'border-sky-500/35 bg-sky-500/10 text-sky-300',
      dotClass: 'bg-sky-400',
      valueClass: 'text-sky-300',
      barClass: 'bg-sky-400',
      pulseClass: '',
    };
  }
  if (safeBac <= 0.5) {
    return {
      label: '0,3–0,5 ‰ · Erhöht',
      badgeClass: 'border-amber-500/40 bg-amber-500/12 text-amber-300',
      dotClass: 'bg-amber-400',
      valueClass: 'text-amber-300',
      barClass: 'bg-amber-400',
      pulseClass: 'vault-glow-amber',
    };
  }
  return {
    label: '> 0,5 ‰ · Hoch',
    badgeClass: 'border-rose-500/45 bg-rose-500/15 text-rose-300',
    dotClass: 'bg-rose-400',
    valueClass: 'text-rose-300',
    barClass: 'bg-rose-500',
    pulseClass: 'vault-glow-rose',
  };
}

/**
 * Lädt gespeicherten Zustand sicher aus dem localStorage.
 */
function loadInitialState() {
  const defaults = {
    gender: 'male',
    weightKg: '75',
    hoursElapsed: '0',
    eliminationRate: 0.15,
    drinks: [],
  };

  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return defaults;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return defaults;

    const gender = parsed.gender === 'female' ? 'female' : 'male';
    const weightNum = parseSafeNumber(parsed.weightKg, 75);
    const weightKg = weightNum > 0 && weightNum <= 350 ? String(weightNum) : '75';
    const hoursNum = parseSafeNumber(parsed.hoursElapsed, 0);
    const hoursElapsed = hoursNum >= 0 && hoursNum <= 72 ? String(hoursNum) : '0';
    const rateNum = parseSafeNumber(parsed.eliminationRate, 0.15);
    const eliminationRate = Math.min(0.15, Math.max(0.1, rateNum));

    const drinks = Array.isArray(parsed.drinks)
      ? parsed.drinks
          .filter(
            (d) =>
              d &&
              typeof d.name === 'string' &&
              parseSafeNumber(d.volumeMl, 0) > 0 &&
              parseSafeNumber(d.abv, -1) >= 0 &&
              parseSafeNumber(d.count, 0) > 0
          )
          .map((d, idx) => ({
            id: typeof d.id === 'string' ? d.id : `drink-${idx}-${Date.now()}`,
            name: d.name.slice(0, 80),
            volumeMl: parseSafeNumber(d.volumeMl, 330),
            abv: Math.min(100, Math.max(0, parseSafeNumber(d.abv, 5))),
            count: Math.max(1, Math.floor(parseSafeNumber(d.count, 1))),
          }))
      : [];

    return { gender, weightKg, hoursElapsed, eliminationRate, drinks };
  } catch {
    return defaults;
  }
}

/**
 * Hook für weiche Zahlen-Interpolation (requestAnimationFrame, ohne externe Libs).
 */
function useAnimatedNumber(target, duration = 320) {
  const safeTarget = Number.isFinite(target) ? target : 0;
  const [displayValue, setDisplayValue] = useState(safeTarget);
  const currentRef = useRef(safeTarget);

  useEffect(() => {
    const startValue = currentRef.current;
    const delta = safeTarget - startValue;
    if (Math.abs(delta) < 0.0005) {
      currentRef.current = safeTarget;
      setDisplayValue(safeTarget);
      return undefined;
    }

    let frameId = null;
    const startTime = performance.now();

    const step = (now) => {
      const elapsed = now - startTime;
      const t = Math.min(1, elapsed / duration);
      // Ease-out cubic
      const eased = 1 - Math.pow(1 - t, 3);
      const next = startValue + delta * eased;
      currentRef.current = next;
      setDisplayValue(next);
      if (t < 1) {
        frameId = window.requestAnimationFrame(step);
      } else {
        currentRef.current = safeTarget;
        setDisplayValue(safeTarget);
      }
    };

    frameId = window.requestAnimationFrame(step);
    return () => {
      if (frameId !== null) window.cancelAnimationFrame(frameId);
    };
  }, [safeTarget, duration]);

  return displayValue;
}

/**
 * Liefert klare Inline-SVG-Icons für die Ein-Klick-Party-Leiste.
 */
function renderPartyDrinkIcon(iconKey) {
  switch (iconKey) {
    case 'beerLarge':
      return (
        <svg className="h-5 w-5 shrink-0 text-cyan-300" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M5 7h10v11a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V7Z" />
          <path d="M15 9h2.5a2 2 0 0 1 0 4H15" />
          <path d="M5 7a3 3 0 0 1 3-3 3.2 3.2 0 0 1 4 0 3 3 0 0 1 3 3" />
          <line x1="8.5" y1="11" x2="8.5" y2="16" />
          <line x1="11.5" y1="11" x2="11.5" y2="16" />
        </svg>
      );
    case 'beerSmall':
      return (
        <svg className="h-5 w-5 shrink-0 text-sky-300" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M10 3h4v3.5l2.5 3.5V19a2 2 0 0 1-2 2h-5a2 2 0 0 1-2-2v-9L10 6.5V3Z" />
          <line x1="9.5" y1="3" x2="14.5" y2="3" />
          <line x1="7.5" y1="13" x2="16.5" y2="13" />
        </svg>
      );
    case 'wine':
      return (
        <svg className="h-5 w-5 shrink-0 text-rose-300" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M7 3h10l-1 7a4 4 0 0 1-8 0L7 3Z" />
          <line x1="12" y1="14" x2="12" y2="21" />
          <line x1="8" y1="21" x2="16" y2="21" />
        </svg>
      );
    case 'shot':
      return (
        <svg className="h-5 w-5 shrink-0 text-amber-300" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M6.5 6h11l-1.5 13a2 2 0 0 1-2 1.8h-4a2 2 0 0 1-2-1.8L6.5 6Z" />
          <line x1="7.5" y1="11.5" x2="16.5" y2="11.5" />
        </svg>
      );
    default:
      return (
        <svg className="h-5 w-5 shrink-0 text-cyan-300" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M7 6h10l-1.2 14a1.5 1.5 0 0 1-1.5 1.4H9.7A1.5 1.5 0 0 1 8.2 20L7 6Z" />
          <path d="M14 6l2-3.5" />
          <circle cx="11" cy="12" r="1.2" />
          <circle cx="13.5" cy="15.5" r="1.2" />
        </svg>
      );
  }
}

// ============================================================================
// Isolierte Komponente: Abbau-Kurve (12-Stunden-Prognose, rein React + SVG)
// ============================================================================

function DecayCurveChart({ currentPromille, decayRate, className = '', showDetails = true }) {
  const svgRef = useRef(null);
  const [selectedHour, setSelectedHour] = useState(0);
  const [baseTimestamp] = useState(() => Date.now());

  const safePromille = Number.isFinite(currentPromille) ? Math.max(0, currentPromille) : 0;
  const safeDecay =
    Number.isFinite(decayRate) && decayRate > 0 ? decayRate : 0.15;

  const totalHours = 12;

  // 13 diskrete Stunden-Punkte (0h bis 12h)
  const points = useMemo(() => {
    return Array.from({ length: totalHours + 1 }, (_, hour) => {
      const value = Math.max(0, safePromille - safeDecay * hour);
      const date = new Date(baseTimestamp + hour * 3600 * 1000);
      const timeLabel = date.toLocaleTimeString('de-DE', {
        hour: '2-digit',
        minute: '2-digit',
      });
      return { hour, value, timeLabel };
    });
  }, [safePromille, safeDecay, baseTimestamp]);

  // SVG-Koordinatensystem
  const width = 640;
  const height = 210;
  const padLeft = 42;
  const padRight = 18;
  const padTop = 18;
  const padBottom = 30;
  const chartW = width - padLeft - padRight;
  const chartH = height - padTop - padBottom;

  const maxY = useMemo(() => {
    const rawMax = Math.max(0.8, safePromille * 1.15);
    return Math.ceil(rawMax * 5) / 5; // Rundung auf 0,2-Schritte
  }, [safePromille]);

  const xForHour = (h) => padLeft + (h / totalHours) * chartW;
  const yForValue = (v) => padTop + chartH - (Math.min(maxY, Math.max(0, v)) / maxY) * chartH;

  // Exakter Nullpunkt innerhalb von 0..12h, damit die Kurve präzise auf 0,0 aufsetzt
  const pathCoords = useMemo(() => {
    const coords = points.map((p) => ({ x: xForHour(p.hour), y: yForValue(p.value) }));
    const zeroHour = safePromille > 0 ? safePromille / safeDecay : 0;
    if (zeroHour > 0 && zeroHour < totalHours && !Number.isInteger(zeroHour)) {
      const insertIdx = Math.ceil(zeroHour);
      coords.splice(insertIdx, 0, {
        x: xForHour(zeroHour),
        y: yForValue(0),
      });
    }
    return coords;
  }, [points, safePromille, safeDecay, maxY]);

  const linePath = useMemo(() => {
    return pathCoords
      .map((pt, idx) => `${idx === 0 ? 'M' : 'L'} ${pt.x.toFixed(1)} ${pt.y.toFixed(1)}`)
      .join(' ');
  }, [pathCoords]);

  const areaPath = useMemo(() => {
    if (pathCoords.length === 0) return '';
    const first = pathCoords[0];
    const last = pathCoords[pathCoords.length - 1];
    const bottomY = yForValue(0).toFixed(1);
    return `${linePath} L ${last.x.toFixed(1)} ${bottomY} L ${first.x.toFixed(1)} ${bottomY} Z`;
  }, [linePath, pathCoords, maxY]);

  const yTicks = useMemo(() => {
    const step = maxY <= 1.0 ? 0.2 : maxY <= 2.0 ? 0.5 : 1.0;
    const ticks = [];
    for (let v = 0; v <= maxY + 0.001; v += step) {
      ticks.push(Math.round(v * 100) / 100);
    }
    return ticks;
  }, [maxY]);

  const ref05Y = yForValue(0.5);
  const activePoint = points[Math.min(totalHours, Math.max(0, selectedHour))] || points[0];
  const activeX = xForHour(activePoint.hour);
  const activeY = yForValue(activePoint.value);

  // Maus- & Touch-Interaktion: auf den nächsten Stunden-Punkt einrasten
  const updateFromClientX = (clientX) => {
    const svgEl = svgRef.current;
    if (!svgEl) return;
    const rect = svgEl.getBoundingClientRect();
    if (rect.width <= 0) return;
    const svgX = ((clientX - rect.left) / rect.width) * width;
    const ratio = (svgX - padLeft) / chartW;
    const snapped = Math.round(Math.min(1, Math.max(0, ratio)) * totalHours);
    setSelectedHour(snapped);
  };

  const handlePointerMove = (e) => {
    updateFromClientX(e.clientX);
  };

  const handleTouchMove = (e) => {
    if (e.touches && e.touches.length > 0) {
      updateFromClientX(e.touches[0].clientX);
    }
  };

  return (
    <section
      aria-label="Abbau-Kurve über 12 Stunden"
      className={`vault-fade-in flex flex-col justify-between rounded-2xl border border-cyan-500/25 bg-slate-900/90 p-4 shadow-xl shadow-black/30 backdrop-blur-md ${className}`}
      style={{ animationDelay: '110ms' }}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-sm font-semibold tracking-wide text-slate-100">
              Abbau-Kurve (12 Stunden)
            </h2>
            {showDetails && (
              <span className="rounded-full border border-slate-700/80 bg-slate-950/70 px-2 py-0.5 font-mono text-[10px] text-slate-400 tabular-nums">
                −{formatDE(safeDecay, 2)} ‰/h
              </span>
            )}
          </div>
          {showDetails && (
            <p className="text-[11px] text-slate-400">
              Tippen oder darüberfahren für stündliche Richtwerte
            </p>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-1.5 rounded-xl border border-slate-800 bg-slate-950/80 px-2.5 py-1.5 transition-colors duration-300">
          <span className="font-mono text-xs text-slate-400 tabular-nums">
            +{activePoint.hour}h ({activePoint.timeLabel} Uhr)
          </span>
          <span className="text-slate-600">·</span>
          <span className="font-mono text-sm font-bold text-cyan-300 tabular-nums">
            {formatDE(activePoint.value, 2)} ‰
          </span>
        </div>
      </div>

      <div className="mt-2.5 h-48 w-full select-none">
        <svg
          ref={svgRef}
          viewBox={`0 0 ${width} ${height}`}
          preserveAspectRatio="none"
          className="h-full w-full touch-none overflow-visible"
          onPointerMove={handlePointerMove}
          onPointerDown={handlePointerMove}
          onTouchStart={handleTouchMove}
          onTouchMove={handleTouchMove}
          role="img"
          aria-label={`Abbau-Kurve beginnend bei ${formatDE(safePromille, 2)} Promille`}
        >
          <defs>
            <linearGradient id="alcvaultAreaGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#22d3ee" stopOpacity="0.34" />
              <stop offset="70%" stopColor="#0284c7" stopOpacity="0.08" />
              <stop offset="100%" stopColor="#020617" stopOpacity="0" />
            </linearGradient>
            <linearGradient id="alcvaultLineGrad" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#38bdf8" />
              <stop offset="100%" stopColor="#22d3ee" />
            </linearGradient>
          </defs>

          {/* Horizontale Rasterlinien & Y-Achsen-Labels */}
          {yTicks.map((tick) => {
            const y = yForValue(tick);
            return (
              <g key={tick}>
                <line
                  x1={padLeft}
                  x2={width - padRight}
                  y1={y}
                  y2={y}
                  stroke="#1e293b"
                  strokeWidth="1"
                />
                <text
                  x={padLeft - 8}
                  y={y + 3.5}
                  textAnchor="end"
                  fill="#64748b"
                  fontSize="10"
                  fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
                >
                  {formatDE(tick, 1)}
                </text>
              </g>
            );
          })}

          {/* Gestrichelte Referenzlinie bei 0,5 ‰ */}
          {0.5 <= maxY && (
            <g>
              <line
                x1={padLeft}
                x2={width - padRight}
                y1={ref05Y}
                y2={ref05Y}
                stroke="#f59e0b"
                strokeOpacity="0.7"
                strokeWidth="1.25"
                strokeDasharray="5 4"
              />
              <text
                x={width - padRight - 2}
                y={ref05Y - 5}
                textAnchor="end"
                fill="#fbbf24"
                fontSize="10"
                fontWeight="600"
                fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
              >
                0,5 ‰ Grenze
              </text>
            </g>
          )}

          {/* Fläche & Linie */}
          <path d={areaPath} fill="url(#alcvaultAreaGrad)" />
          <path
            d={linePath}
            fill="none"
            stroke="url(#alcvaultLineGrad)"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />

          {/* X-Achsen-Labels (alle 2 Stunden) */}
          {points
            .filter((p) => p.hour % 2 === 0)
            .map((p) => (
              <text
                key={p.hour}
                x={xForHour(p.hour)}
                y={height - 8}
                textAnchor="middle"
                fill={p.hour === activePoint.hour ? '#67e8f9' : '#64748b'}
                fontSize="10"
                fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
              >
                +{p.hour}h
              </text>
            ))}

          {/* Vertikale Hilfslinie & aktiver Datenpunkt */}
          <line
            x1={activeX}
            x2={activeX}
            y1={padTop}
            y2={padTop + chartH}
            stroke="#38bdf8"
            strokeOpacity="0.45"
            strokeWidth="1.25"
            strokeDasharray="3 3"
          />
          <circle cx={activeX} cy={activeY} r="7" fill="#22d3ee" fillOpacity="0.22" />
          <circle
            cx={activeX}
            cy={activeY}
            r="4"
            fill="#020617"
            stroke="#38bdf8"
            strokeWidth="2.2"
          />
        </svg>
      </div>
    </section>
  );
}

// ============================================================================
// Isolierte Komponente: Tab „Kosten & Risiken“
// ============================================================================

const LEGAL_THRESHOLDS = [
  {
    id: 'probation',
    range: '0,0 ‰ (Probezeit / u21)',
    fine: '250 € + Gebühren',
    points: '1 Punkt',
    ban: 'Aufbauseminar + 2 J. Probezeit',
    min: 0.01,
    max: 0.499,
    probationOnly: true,
  },
  {
    id: 'relative',
    range: 'ab 0,3 ‰ (mit Ausfällen)',
    fine: 'Geld-/Freiheitsstrafe',
    points: '3 Punkte',
    ban: 'Führerscheinentzug (≥ 6 Mon.)',
    min: 0.3,
    max: 0.499,
    probationOnly: false,
  },
  {
    id: 'owig',
    range: '0,50 – 1,09 ‰ (Erstverstoß)',
    fine: '500 € (Wdh.: 1.000–1.500 €)',
    points: '2 Punkte',
    ban: '1 Mon. Fahrverbot (Wdh.: 3 Mon.)',
    min: 0.5,
    max: 1.099,
    probationOnly: false,
  },
  {
    id: 'absolute',
    range: 'ab 1,10 ‰ (Straftat)',
    fine: 'ca. 1–2 Monatsgehälter',
    points: '3 Punkte',
    ban: 'Entzug + Sperrfrist (6–12+ Mon.)',
    min: 1.1,
    max: 1.599,
    probationOnly: false,
  },
  {
    id: 'mpu',
    range: 'ab 1,60 ‰ (MPU-Pflicht)',
    fine: 'Geld-/Freiheitsstrafe',
    points: '3 Punkte',
    ban: 'Entzug + MPU & Abstinenznachweis',
    min: 1.6,
    max: Infinity,
    probationOnly: false,
  },
];

const HEALTH_CARDS = [
  {
    title: 'Reaktion & Tunnelblick',
    badge: 'ab ~0,3 ‰',
    text: 'Schon bei geringen Werten verlangsamt sich die Reaktionszeit messbar; Entfernungen werden falsch eingeschätzt und das periphere Sichtfeld verengt sich.',
  },
  {
    title: 'Restalkohol am Folgetag',
    badge: 'Unterschätzt',
    text: 'Der Körper baut Alkohol konstant langsam ab (~0,10–0,15 ‰/h). Schlaf, Kaffee oder Duschen beschleunigen den Abbau in der Leber nicht.',
  },
  {
    title: 'Leber & Herz-Kreislauf',
    badge: 'Belastung',
    text: 'Regelmäßiger oder hoher Konsum belastet Leberzellen, erhöht Blutdruck und begünstigt Herzrhythmusstörungen sowie Schlafstörungen.',
  },
  {
    title: 'Mischkonsum-Risiko',
    badge: 'Kritisch',
    text: 'Kombinationen mit Medikamenten, Energy-Drinks oder anderen Substanzen können Rauschwirkung unberechenbar verstärken und Kreislaufkollapse auslösen.',
  },
];

function RisksAndCostsTab({ currentPromille }) {
  const [isProbationOrU21, setIsProbationOrU21] = useState(false);
  const bac = Number.isFinite(currentPromille) ? Math.max(0, currentPromille) : 0;

  const simulation = useMemo(() => {
    if (bac < 0.01) {
      return {
        tierLabel: '0,00 ‰ · Kein Alkohol-Verstoß',
        toneClass: 'border-emerald-500/35 bg-emerald-500/10 text-emerald-300',
        fineRange: '0 €',
        mpuRange: '0 €',
        insuranceRisk: 'Gering',
        totalRange: '0 €',
        activeRowId: null,
      };
    }

    if (bac >= 1.6) {
      return {
        tierLabel: 'ab 1,60 ‰ · Straftat & MPU-Pflicht',
        toneClass: 'border-rose-500/45 bg-rose-500/15 text-rose-300',
        fineRange: '1.500 – 4.500 €+',
        mpuRange: '2.000 – 3.800 €',
        insuranceRisk: 'Regress bis 5.000 € + Kasko-Verlust',
        totalRange: 'ca. 3.500 – 8.300 €+',
        activeRowId: 'mpu',
      };
    }

    if (bac >= 1.1) {
      return {
        tierLabel: '1,10 – 1,59 ‰ · Absolute Fahruntüchtigkeit',
        toneClass: 'border-rose-500/40 bg-rose-500/12 text-rose-300',
        fineRange: '1.200 – 3.500 €+',
        mpuRange: '0 – 2.500 € (je nach Fall)',
        insuranceRisk: 'Regress bis 5.000 € + Kasko-Verlust',
        totalRange: 'ca. 1.800 – 6.000 €+',
        activeRowId: 'absolute',
      };
    }

    if (bac >= 0.5) {
      return {
        tierLabel: '0,50 – 1,09 ‰ · Ordnungswidrigkeit (Erstverstoß)',
        toneClass: 'border-amber-500/40 bg-amber-500/12 text-amber-300',
        fineRange: '500 € (+ Gebühren)',
        mpuRange: '0 € (bei Wdh. möglich)',
        insuranceRisk: 'Kasko-Kürzung bei Unfall möglich',
        totalRange: 'ca. 530 – 1.500 €+',
        activeRowId: 'owig',
      };
    }

    if (isProbationOrU21) {
      return {
        tierLabel: 'Probezeit / u21 · 0,0-‰-Verstoß',
        toneClass: 'border-amber-500/40 bg-amber-500/12 text-amber-300',
        fineRange: '250 € (+ Gebühren)',
        mpuRange: 'Aufbauseminar: 350 – 600 €',
        insuranceRisk: 'Kasko-Kürzung bei Unfall möglich',
        totalRange: 'ca. 630 – 900 €',
        activeRowId: 'probation',
      };
    }

    if (bac >= 0.3) {
      return {
        tierLabel: '0,30 – 0,49 ‰ · Risiko bei Ausfallerscheinungen',
        toneClass: 'border-sky-500/35 bg-sky-500/10 text-sky-300',
        fineRange: '0 € (ohne Ausfälle) / Straftat bei Unfall',
        mpuRange: '0 € (mit Ausfällen ggf. hoch)',
        insuranceRisk: 'Erhöht bei Unfallbeteiligung',
        totalRange: '0 € bis mehrere Tausend € (bei Unfall)',
        activeRowId: 'relative',
      };
    }

    return {
      tierLabel: '< 0,30 ‰ · Unter allgemeiner Grenze',
      toneClass: 'border-sky-500/35 bg-sky-500/10 text-sky-300',
      fineRange: '0 € (außer Probezeit/u21)',
      mpuRange: '0 €',
      insuranceRisk: 'Gering (ohne Ausfälle)',
      totalRange: '0 €',
      activeRowId: null,
    };
  }, [bac, isProbationOrU21]);

  return (
    <main className="mt-3 grid flex-1 grid-cols-1 gap-4 lg:grid-cols-12">
      {/* Kosten-Simulator */}
      <section className="vault-fade-in rounded-2xl border border-cyan-500/25 bg-slate-900/90 p-4 shadow-xl shadow-black/30 lg:col-span-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-semibold tracking-wide text-slate-100">
              Kosten-Simulator (Orientierung)
            </h2>
            <p className="text-xs text-slate-400">
              Basis: aktueller Rechner-Richtwert ({formatDE(bac, 2)} ‰)
            </p>
          </div>
          <span
            className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium ${simulation.toneClass}`}
          >
            {simulation.tierLabel}
          </span>
        </div>

        {/* Toggle Probezeit / u21 */}
        <div className="mt-3 flex items-center justify-between gap-3 rounded-xl border border-slate-800 bg-slate-950/75 px-3 py-2.5">
          <span className="text-xs text-slate-300">Probezeit oder unter 21 Jahre (0,0 ‰)</span>
          <button
            type="button"
            role="switch"
            aria-checked={isProbationOrU21}
            onClick={() => setIsProbationOrU21((v) => !v)}
            className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full border transition-colors ${FOCUS_RING_CLASS} ${
              isProbationOrU21
                ? 'border-cyan-400/60 bg-cyan-500/35'
                : 'border-slate-700 bg-slate-800'
            }`}
          >
            <span
              className={`inline-block h-5 w-5 rounded-full bg-slate-100 transition-transform ${
                isProbationOrU21 ? 'translate-x-6' : 'translate-x-1'
              }`}
            />
          </button>
        </div>

        <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
          <div className="rounded-xl border border-slate-800/90 bg-slate-950/70 p-3">
            <div className="text-[11px] uppercase tracking-wider text-slate-400">
              Bußgeld / Strafe
            </div>
            <div className="mt-1 font-mono text-sm font-semibold text-slate-100">
              {simulation.fineRange}
            </div>
          </div>
          <div className="rounded-xl border border-slate-800/90 bg-slate-950/70 p-3">
            <div className="text-[11px] uppercase tracking-wider text-slate-400">
              MPU / Seminar
            </div>
            <div className="mt-1 font-mono text-sm font-semibold text-slate-100">
              {simulation.mpuRange}
            </div>
          </div>
          <div className="rounded-xl border border-slate-800/90 bg-slate-950/70 p-3">
            <div className="text-[11px] uppercase tracking-wider text-slate-400">
              Versicherungsrisiko
            </div>
            <div className="mt-1 text-xs font-medium text-amber-200/90">
              {simulation.insuranceRisk}
            </div>
          </div>
          <div className="rounded-xl border border-cyan-500/30 bg-cyan-500/10 p-3">
            <div className="text-[11px] uppercase tracking-wider text-cyan-300/90">
              Grober Gesamtrahmen
            </div>
            <div className="mt-1 font-mono text-sm font-bold text-cyan-200">
              {simulation.totalRange}
            </div>
          </div>
        </div>

        <p className="mt-3 rounded-xl border border-amber-500/20 bg-amber-500/[0.06] px-3 py-2 text-[11px] leading-relaxed text-amber-200/85">
          <strong className="font-semibold text-amber-300">Hinweis:</strong> Alle Angaben sind
          unverbindliche Orientierungswerte (Deutschland) und ersetzen keine Rechtsberatung.
          Anwalts-, Gerichts- und Folgekosten können deutlich höher ausfallen.
        </p>
      </section>

      {/* Richtwerte-Tabelle */}
      <section className="vault-fade-in rounded-2xl border border-slate-800/90 bg-slate-900/80 p-4 lg:col-span-7">
        <h2 className="text-sm font-semibold tracking-wide text-slate-100">
          Deutsche Promille-Richtwerte im Straßenverkehr
        </h2>
        <p className="mt-0.5 text-xs text-slate-400">
          Überblick zu typischen Folgen bei erstmaligem Verstoß (Stand: Orientierung DE)
        </p>

        <div className="mt-3 overflow-x-auto rounded-xl border border-slate-800">
          <table className="w-full min-w-[520px] border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-slate-800 bg-slate-950/90 text-[11px] uppercase tracking-wider text-slate-400">
                <th className="px-3 py-2.5 font-semibold">Grenzwert</th>
                <th className="px-3 py-2.5 font-semibold">Bußgeld / Strafe</th>
                <th className="px-3 py-2.5 font-semibold">Punkte</th>
                <th className="px-3 py-2.5 font-semibold">Fahrverbot / Entzug</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/80">
              {LEGAL_THRESHOLDS.map((row) => {
                const isActive = simulation.activeRowId === row.id;
                return (
                  <tr
                    key={row.id}
                    className={`transition-colors ${
                      isActive ? 'bg-cyan-500/15 text-cyan-100' : 'bg-slate-950/40 text-slate-300'
                    }`}
                  >
                    <td className="px-3 py-2.5 font-mono font-semibold whitespace-nowrap">
                      {row.range}
                    </td>
                    <td className="px-3 py-2.5">{row.fine}</td>
                    <td className="px-3 py-2.5 font-mono whitespace-nowrap">{row.points}</td>
                    <td className="px-3 py-2.5">{row.ban}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      {/* Gesundheits-Cards */}
      <section className="vault-fade-in grid grid-cols-1 gap-3 sm:grid-cols-2 lg:col-span-12 lg:grid-cols-4">
        {HEALTH_CARDS.map((card) => (
          <article
            key={card.title}
            className="rounded-2xl border border-cyan-500/20 bg-slate-900/80 p-4 transition-colors hover:border-cyan-500/40"
          >
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-sm font-semibold text-slate-100">{card.title}</h3>
              <span className="shrink-0 rounded-full border border-sky-500/30 bg-sky-500/10 px-2 py-0.5 text-[10px] font-medium text-sky-300">
                {card.badge}
              </span>
            </div>
            <p className="mt-2 text-xs leading-relaxed text-slate-400">{card.text}</p>
          </article>
        ))}
      </section>
    </main>
  );
}

// ============================================================================
// Isolierte Komponente: Tab „Sensor (Beta)“ – Prototyp Promillemesser
// ============================================================================

const SENSOR_PHASES = [
  { key: 'Idle', label: 'Idle', hint: 'Bereit für Messzyklus', durationMs: 0 },
  { key: 'Warmup', label: 'Warmup', hint: 'Heizelement stabilisiert Sensorzelle', durationMs: 2000 },
  { key: 'Blow', label: 'Blow', hint: 'Gleichmäßig pusten (Atemprobe läuft)', durationMs: 3200 },
  { key: 'Peak', label: 'Peak', hint: 'Maximalwert wird erfasst & stabilisiert', durationMs: 1800 },
  { key: 'Recovery', label: 'Recovery', hint: 'Sensorkurve klingt kontrolliert ab', durationMs: 2200 },
  { key: 'Purge', label: 'Purge', hint: 'Spülphase – Rückkehr auf Basislinie', durationMs: 1800 },
];

const ACTIVE_SENSOR_PHASES = SENSOR_PHASES.slice(1);
const TOTAL_CYCLE_MS = ACTIVE_SENSOR_PHASES.reduce((acc, p) => acc + p.durationMs, 0);

const SENSOR_SCENARIOS = [
  {
    id: 'plausible',
    label: 'Synchron (≈ Widmark)',
    desc: 'Simuliert eine kalibrierte Messung nahe am Widmark-Richtwert.',
  },
  {
    id: 'mouth',
    label: 'Mundrestalkohol (+0,38 ‰)',
    desc: 'Simuliert zu kurz zurückliegenden Schluck mit erhöhtem Sensor-Peak.',
  },
  {
    id: 'calibration',
    label: 'Kalibrier-Drift (−0,22 ‰)',
    desc: 'Simuliert abweichende Sensorkennlinie / fällige Kalibrierung.',
  },
];

// Lokale ErrorBoundary zur defensiven Absicherung des Sensor-Tabs & der Kurve
class SensorErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
    this.handleReset = this.handleReset.bind(this);
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch(error) {
    if (typeof console !== 'undefined' && typeof console.error === 'function') {
      console.error('AlcVault SensorErrorBoundary:', error);
    }
  }

  handleReset() {
    this.setState({ hasError: false });
    if (typeof this.props.onReset === 'function') {
      this.props.onReset();
    }
  }

  render() {
    if (this.state.hasError) {
      return (
        <div
          role="alert"
          className="mt-3 flex flex-col items-center justify-center gap-3 rounded-2xl border border-rose-500/35 bg-slate-900/90 p-5 text-center shadow-lg shadow-black/30"
        >
          <p className="text-sm font-medium text-rose-200">
            Sensor-Kurve konnte nicht gerendert werden – Reset
          </p>
          <button
            type="button"
            onClick={this.handleReset}
            className={`inline-flex min-h-[44px] items-center justify-center rounded-xl border border-cyan-500/50 bg-cyan-500/20 px-4 py-2 text-xs font-semibold text-cyan-100 hover:bg-cyan-500/30 ${TACTILE_BTN_CLASS} ${FOCUS_RING_CLASS}`}
          >
            Reset
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}

function SensorBetaTab({ currentPromille }) {
  const widmarkBac = Number.isFinite(currentPromille) ? Math.max(0, currentPromille) : 0;

  // State-Machine für den Messzyklus
  const [phase, setPhase] = useState('Idle');
  const [phaseProgress, setPhaseProgress] = useState(0);
  const [totalProgress, setTotalProgress] = useState(0);
  const [scenario, setScenario] = useState('plausible');
  const [samples, setSamples] = useState([]);
  const [liveReading, setLiveReading] = useState(0);
  const [measuredPeak, setMeasuredPeak] = useState(null);
  const [cycleCompleted, setCycleCompleted] = useState(false);

  // Hardware-Bridge (BLE / Serial) – optional & mit Feature Detection
  const [hwPreviewEnabled, setHwPreviewEnabled] = useState(false);
  const [hwStatusMessage, setHwStatusMessage] = useState('');

  const timerRef = useRef(null);
  const peakRef = useRef(0);
  const plotBoxRef = useRef(null);
  const [plotSize, setPlotSize] = useState({ width: 0, height: 0 });

  // Misst die tatsächliche Containergröße, um HTML-Overlays exakt an das meet-SVG auszurichten
  useEffect(() => {
    const el = plotBoxRef.current;
    if (!el) return undefined;

    const updateSize = () => {
      try {
        const rect = el.getBoundingClientRect();
        if (rect && Number.isFinite(rect.width) && Number.isFinite(rect.height)) {
          setPlotSize((prev) =>
            Math.abs(prev.width - rect.width) > 0.5 || Math.abs(prev.height - rect.height) > 0.5
              ? { width: rect.width, height: rect.height }
              : prev
          );
        }
      } catch {
        // Ignorieren
      }
    };

    updateSize();

    if (typeof ResizeObserver !== 'undefined') {
      const observer = new ResizeObserver(updateSize);
      observer.observe(el);
      return () => observer.disconnect();
    }

    window.addEventListener('resize', updateSize);
    return () => window.removeEventListener('resize', updateSize);
  }, []);

  const hwSupport = useMemo(() => {
    const hasNav = typeof navigator !== 'undefined';
    const hasBle = hasNav && 'bluetooth' in navigator;
    const hasSerial = hasNav && 'serial' in navigator;
    const isSecure = typeof window !== 'undefined' ? Boolean(window.isSecureContext) : false;
    return {
      hasBle,
      hasSerial,
      hasAny: hasBle || hasSerial,
      isSecure,
    };
  }, []);

  // Ziel-Peak für das gewählte Simulationsszenario berechnen
  const targetPeakValue = useMemo(() => {
    if (scenario === 'mouth') {
      return Math.round((widmarkBac + 0.38) * 100) / 100;
    }
    if (scenario === 'calibration') {
      if (widmarkBac >= 0.25) {
        return Math.round(Math.max(0.02, widmarkBac - 0.22) * 100) / 100;
      }
      // Falls Widmark nahe 0 liegt, simuliere spürbaren Nullpunkt-Drift
      return Math.round((widmarkBac + 0.22) * 100) / 100;
    }
    // Synchron zum Widmark-Wert (mit minimalem realistischem Sensorrauschen)
    if (widmarkBac < 0.01) return 0.0;
    return Math.round(Math.max(0, widmarkBac + 0.02) * 100) / 100;
  }, [widmarkBac, scenario]);

  const stopTimer = () => {
    if (timerRef.current !== null) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
  };

  useEffect(() => {
    return () => stopTimer();
  }, []);

  // Startet den kompletten State-Machine-Zyklus: Warmup -> Blow -> Peak -> Recovery -> Purge -> Idle
  const handleStartCycle = () => {
    stopTimer();
    const startTs = performance.now();
    const peakTarget = targetPeakValue;
    peakRef.current = 0;

    setPhase('Warmup');
    setPhaseProgress(0);
    setTotalProgress(0);
    setSamples([{ t: 0, v: 0, phase: 'Warmup' }]);
    setLiveReading(0);
    setMeasuredPeak(null);
    setCycleCompleted(false);

    timerRef.current = window.setInterval(() => {
      const elapsed = performance.now() - startTs;

      if (elapsed >= TOTAL_CYCLE_MS) {
        stopTimer();
        setPhase('Idle');
        setPhaseProgress(100);
        setTotalProgress(100);
        setLiveReading(0);
        setMeasuredPeak(Math.round(peakRef.current * 100) / 100);
        setCycleCompleted(true);
        setSamples((prev) => [
          ...prev,
          { t: TOTAL_CYCLE_MS / 1000, v: 0, phase: 'Purge' },
        ]);
        return;
      }

      // Aktuelle Phase und lokalen Fortschritt bestimmen
      let acc = 0;
      let activePhase = ACTIVE_SENSOR_PHASES[0];
      let localElapsed = 0;
      for (const p of ACTIVE_SENSOR_PHASES) {
        if (elapsed < acc + p.durationMs) {
          activePhase = p;
          localElapsed = elapsed - acc;
          break;
        }
        acc += p.durationMs;
      }

      const localRatio = Math.min(1, Math.max(0, localElapsed / activePhase.durationMs));
      const totalRatio = Math.min(1, Math.max(0, elapsed / TOTAL_CYCLE_MS));

      // Realistisches Signalprofil pro Phase mit feinem Sensorrauschen
      const jitter = (Math.sin(elapsed * 0.025) * 0.008 + Math.cos(elapsed * 0.061) * 0.006);
      let signal = 0;

      if (activePhase.key === 'Warmup') {
        signal = Math.max(0, 0.015 * Math.sin(localRatio * Math.PI) + jitter * 0.4);
      } else if (activePhase.key === 'Blow') {
        // S-Kurve beim Anblasen Richtung Peak
        const ease = 1 - Math.pow(1 - localRatio, 2.3);
        signal = Math.max(0, peakTarget * ease + jitter);
      } else if (activePhase.key === 'Peak') {
        // Stabilisiertes Plateau nahe Spitzenwert
        signal = Math.max(0, peakTarget * (0.985 + 0.015 * Math.sin(localRatio * Math.PI)) + jitter * 0.5);
      } else if (activePhase.key === 'Recovery') {
        // Exponentieller Abfall nach Ende der Atemprobe
        const decay = Math.exp(-2.4 * localRatio);
        signal = Math.max(0, peakTarget * decay + jitter * 0.5);
      } else if (activePhase.key === 'Purge') {
        // Spülung auf saubere Null-Basislinie
        const residual = peakTarget * Math.exp(-2.4) * (1 - localRatio);
        signal = Math.max(0, residual + jitter * 0.25);
      }

      const clampedSignal = Math.round(Math.max(0, signal) * 1000) / 1000;
      if (activePhase.key === 'Blow' || activePhase.key === 'Peak') {
        if (clampedSignal > peakRef.current) {
          peakRef.current = clampedSignal;
        }
      }

      setPhase(activePhase.key);
      setPhaseProgress(Math.round(localRatio * 100));
      setTotalProgress(Math.round(totalRatio * 100));
      setLiveReading(clampedSignal);
      setSamples((prev) => [
        ...prev.slice(-140),
        { t: elapsed / 1000, v: clampedSignal, phase: activePhase.key },
      ]);
    }, 90);
  };

  const handleAbortCycle = () => {
    stopTimer();
    setPhase('Idle');
    setPhaseProgress(0);
    setTotalProgress(0);
    setLiveReading(0);
  };

  const handleResetSensor = () => {
    stopTimer();
    setPhase('Idle');
    setPhaseProgress(0);
    setTotalProgress(0);
    setSamples([]);
    setLiveReading(0);
    setMeasuredPeak(null);
    setCycleCompleted(false);
    setHwStatusMessage('');
  };

  const handleHardwareConnect = (mode) => {
    if (!hwSupport.hasAny) {
      setHwStatusMessage(
        'Browser-API nicht verfügbar: Web Bluetooth / Web Serial wird in diesem Browser nicht unterstützt.'
      );
      return;
    }
    if (mode === 'ble' && !hwSupport.hasBle) {
      setHwStatusMessage('Web Bluetooth ist in diesem Browser nicht verfügbar.');
      return;
    }
    if (mode === 'serial' && !hwSupport.hasSerial) {
      setHwStatusMessage('Web Serial ist in diesem Browser nicht verfügbar.');
      return;
    }
    setHwStatusMessage(
      mode === 'ble'
        ? 'BLE-Schnittstelle bereit (Prototyp-Stub): Im Beta-Modus wird noch kein echtes GATT-Gerät gekoppelt.'
        : 'Serial-Schnittstelle bereit (Prototyp-Stub): Im Beta-Modus wird noch kein COM-/USB-Port geöffnet.'
    );
  };

  const isRunning = phase !== 'Idle';
  const currentPhaseMeta =
    SENSOR_PHASES.find((p) => p.key === phase) || SENSOR_PHASES[0];

  // Vergleichs-Analyse zwischen Sensor-Peak und Widmark-Richtwert
  const comparison = useMemo(() => {
    if (measuredPeak === null) {
      return {
        hasResult: false,
        diff: 0,
        statusLabel: isRunning ? 'Messung läuft' : 'Kein Messwert',
        toneClass: 'border-slate-700/80 bg-slate-950/70 text-slate-300',
        headline: isRunning
          ? 'Atemprobe wird ausgewertet…'
          : 'Noch kein Sensor-Peak erfasst',
        advice:
          'Starte links den Messzyklus-Simulator, um den Sensor-Peak direkt mit deinem aktuellen Widmark-Richtwert zu vergleichen.',
      };
    }

    const diff = Math.round((measuredPeak - widmarkBac) * 100) / 100;
    const absDiff = Math.abs(diff);

    if (absDiff <= 0.08) {
      return {
        hasResult: true,
        diff,
        statusLabel: 'Plausibel',
        toneClass: 'border-emerald-500/35 bg-emerald-500/10 text-emerald-200',
        headline: 'Sensorwert und Widmark-Modell stimmen gut überein',
        advice:
          'Die Abweichung liegt im normalen Streubereich (≤ 0,08 ‰). Hinweis: Auch übereinstimmende Werte ersetzen kein amtliches Messgerät.',
      };
    }

    if (diff > 0.08) {
      return {
        hasResult: true,
        diff,
        statusLabel: 'Deutlich höher',
        toneClass: 'border-amber-500/40 bg-amber-500/12 text-amber-200',
        headline: 'Hinweis auf möglichen Mundraum-Restalkohol',
        advice:
          'Der Sensor-Peak liegt spürbar über dem Widmark-Richtwert. Nach dem letzten Schluck mindestens 15 Minuten warten, Mund mit Wasser spülen und Messung wiederholen (oder Kalibrierung prüfen).',
      };
    }

    return {
      hasResult: true,
      diff,
      statusLabel: 'Abweichung / Drift',
      toneClass: 'border-rose-500/40 bg-rose-500/12 text-rose-200',
      headline: 'Möglicher Kalibrierbedarf oder Eingabeabweichung',
      advice:
        'Der Sensor-Peak liegt deutlich unter dem Widmark-Richtwert. Prüfe Sensor-Kalibrierung, Pustetechnik sowie deine Angaben zu Gewicht, Zeit und Getränkemenge.',
    };
  }, [measuredPeak, widmarkBac, isRunning]);

  // Live-SVG-Kurve Dimensionen & Pfade (valides 800x260 Koordinatensystem, meet-Skalierung)
  const svgW = 800;
  const svgH = 260;
  const padL = 12;
  const padR = 12;
  const padT = 18;
  const padB = 14;
  const chartW = svgW - padL - padR;
  const chartH = svgH - padT - padB;
  const maxTimeSec = TOTAL_CYCLE_MS / 1000;
  const safeMaxTime = Number.isFinite(maxTimeSec) && maxTimeSec > 0 ? maxTimeSec : 11;

  const maxY = useMemo(() => {
    const samplePeak = samples.reduce(
      (m, s) => (Number.isFinite(s?.v) ? Math.max(m, s.v) : m),
      0
    );
    const raw = Math.max(0.8, targetPeakValue * 1.2, widmarkBac * 1.15, samplePeak * 1.15);
    const rounded = Math.ceil(raw * 5) / 5;
    return Number.isFinite(rounded) && rounded > 0 ? rounded : 0.8;
  }, [samples, targetPeakValue, widmarkBac]);

  const xForTime = (tSec) => {
    const safeT = Number.isFinite(tSec) ? Math.min(safeMaxTime, Math.max(0, tSec)) : 0;
    const x = padL + (safeT / safeMaxTime) * chartW;
    return Number.isFinite(x) ? x : padL;
  };

  const yForVal = (v) => {
    const safeV = Number.isFinite(v) ? Math.min(maxY, Math.max(0, v)) : 0;
    const y = padT + chartH - (safeV / maxY) * chartH;
    return Number.isFinite(y) ? y : padT + chartH;
  };

  // Rechnet SVG-Koordinaten exakt auf Prozentwerte im umgebenden relative-Container um
  const toOverlayTopPct = (svgY) => {
    const safeY = Number.isFinite(svgY) ? svgY : 0;
    const { width, height } = plotSize;
    if (width > 0 && height > 0) {
      const scale = Math.min(width / svgW, height / svgH);
      const offsetY = (height - svgH * scale) / 2;
      const pct = ((offsetY + safeY * scale) / height) * 100;
      return Number.isFinite(pct) ? Math.min(100, Math.max(0, pct)) : 0;
    }
    const fallback = (safeY / svgH) * 100;
    return Number.isFinite(fallback) ? Math.min(100, Math.max(0, fallback)) : 0;
  };

  const toOverlayLeftPct = (svgX) => {
    const safeX = Number.isFinite(svgX) ? svgX : 0;
    const { width, height } = plotSize;
    if (width > 0 && height > 0) {
      const scale = Math.min(width / svgW, height / svgH);
      const offsetX = (width - svgW * scale) / 2;
      const pct = ((offsetX + safeX * scale) / width) * 100;
      return Number.isFinite(pct) ? Math.min(100, Math.max(0, pct)) : 0;
    }
    const fallback = (safeX / svgW) * 100;
    return Number.isFinite(fallback) ? Math.min(100, Math.max(0, fallback)) : 0;
  };

  const validSamples = useMemo(
    () => samples.filter((s) => s && Number.isFinite(s.t) && Number.isFinite(s.v)),
    [samples]
  );

  const curveLinePath = useMemo(() => {
    if (validSamples.length === 0) return '';
    return validSamples
      .map(
        (s, idx) =>
          `${idx === 0 ? 'M' : 'L'} ${xForTime(s.t).toFixed(1)} ${yForVal(s.v).toFixed(1)}`
      )
      .join(' ');
  }, [validSamples, maxY]);

  const curveAreaPath = useMemo(() => {
    if (validSamples.length < 2 || !curveLinePath) return '';
    const firstX = xForTime(validSamples[0].t).toFixed(1);
    const lastX = xForTime(validSamples[validSamples.length - 1].t).toFixed(1);
    const baseY = yForVal(0).toFixed(1);
    return `${curveLinePath} L ${lastX} ${baseY} L ${firstX} ${baseY} Z`;
  }, [curveLinePath, validSamples, maxY]);

  const yTicks = useMemo(() => {
    const step = maxY <= 1.0 ? 0.2 : maxY <= 2.0 ? 0.5 : 1.0;
    const arr = [];
    for (let v = 0; v <= maxY + 0.001; v += step) {
      arr.push(Math.round(v * 100) / 100);
    }
    return arr;
  }, [maxY]);

  const lastSample = validSamples.length > 0 ? validSamples[validSamples.length - 1] : null;
  const livePoint = useMemo(() => {
    if (!lastSample) return null;
    const cx = xForTime(lastSample.t);
    const cy = yForVal(lastSample.v);
    if (!Number.isFinite(cx) || !Number.isFinite(cy)) return null;
    return { cx, cy };
  }, [lastSample, maxY]);

  const ref05Y = yForVal(0.5);
  const widmarkY = yForVal(widmarkBac);
  const ref05TopPct = toOverlayTopPct(ref05Y);
  const widmarkTopPct = toOverlayTopPct(widmarkY);
  const plotLeftBoundPct = toOverlayLeftPct(padL + 6);
  const plotRightInsetPct = Math.max(0, 100 - toOverlayLeftPct(svgW - padR - 6));

  const sensorStatus = getStatusConfig(measuredPeak !== null ? measuredPeak : liveReading);
  const widmarkStatus = getStatusConfig(widmarkBac);

  return (
    <main className="mt-3 grid flex-1 grid-cols-1 gap-4 lg:grid-cols-12">
      {/* ==================================================================
          1. MESSZYKLUS-SIMULATOR (STATE-MACHINE + LIVE-SVG-KURVE)
         ================================================================== */}
      <section
        aria-label="Messzyklus-Simulator"
        className="vault-fade-in rounded-2xl border border-cyan-500/25 bg-slate-900/90 p-4 shadow-xl shadow-black/30 backdrop-blur-md lg:col-span-7"
      >
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-sm font-semibold tracking-wide text-slate-100">
                Messzyklus-Simulator
              </h2>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-cyan-500/35 bg-cyan-500/10 px-2.5 py-0.5 font-mono text-[11px] font-semibold text-cyan-200">
                <span
                  className={`h-1.5 w-1.5 rounded-full ${
                    isRunning ? 'animate-pulse bg-cyan-300' : 'bg-slate-400'
                  }`}
                  aria-hidden="true"
                />
                {phase}
              </span>
            </div>
            <p className="mt-0.5 text-xs text-slate-400">{currentPhaseMeta.hint}</p>
          </div>

          <div className="flex items-center gap-2 rounded-xl border border-slate-800 bg-slate-950/85 px-3 py-1.5">
            <span className="text-[11px] uppercase tracking-wider text-slate-400">Live</span>
            <span className="font-mono text-lg font-bold text-cyan-300 tabular-nums">
              {formatDE(liveReading, 2)} ‰
            </span>
          </div>
        </div>

        {/* State-Machine Stepper: Idle -> Warmup -> Blow -> Peak -> Recovery -> Purge */}
        <div className="mt-3 flex flex-wrap gap-1.5">
          {SENSOR_PHASES.map((step, idx) => {
            const currentIdx = SENSOR_PHASES.findIndex((p) => p.key === phase);
            const isActive = step.key === phase;
            const isDone =
              (isRunning && idx > 0 && idx < currentIdx) ||
              (!isRunning && cycleCompleted && idx > 0);
            return (
              <div
                key={step.key}
                className={`flex items-center gap-1.5 rounded-lg border px-2.5 py-1 font-mono text-[11px] transition-colors ${
                  isActive
                    ? 'border-cyan-400/60 bg-cyan-500/20 font-semibold text-cyan-100'
                    : isDone
                    ? 'border-emerald-500/35 bg-emerald-500/10 text-emerald-300'
                    : 'border-slate-800 bg-slate-950/60 text-slate-500'
                }`}
              >
                <span className="text-[10px] opacity-75">{idx}</span>
                <span>{step.label}</span>
              </div>
            );
          })}
        </div>

        {/* Fortschrittsbalken (Phase + Gesamtzyklus) */}
        <div className="mt-3 space-y-1.5">
          <div className="flex items-center justify-between text-[11px] text-slate-400">
            <span>
              Zyklus-Fortschritt{' '}
              <span className="font-mono text-slate-300 tabular-nums">
                ({isRunning ? `${phase}: ${phaseProgress}%` : cycleCompleted ? 'Abgeschlossen' : 'Bereit'})
              </span>
            </span>
            <span className="font-mono text-cyan-300 tabular-nums">{totalProgress}%</span>
          </div>
          <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-800">
            <div
              className="h-full rounded-full bg-gradient-to-r from-sky-500 to-cyan-400 transition-all duration-100"
              style={{ width: `${totalProgress}%` }}
            />
          </div>
        </div>

        {/* Live-SVG-Kurve (defensiv gekapselt + HTML-Overlays sauber außerhalb des SVG) */}
        <SensorErrorBoundary onReset={handleResetSensor}>
          <div className="mt-3.5 rounded-xl border border-slate-800/90 bg-slate-950/75 p-2.5">
            <div className="relative flex items-stretch gap-2">
              {/* Y-Achsen-Werte als scharfe HTML-Labels */}
              <div
                aria-hidden="true"
                className="relative w-8 shrink-0 select-none"
              >
                {yTicks.map((tick) => {
                  const topPct = toOverlayTopPct(yForVal(tick));
                  return (
                    <span
                      key={tick}
                      style={{ top: `${topPct}%` }}
                      className="absolute right-0 -translate-y-1/2 font-mono text-[10px] leading-none text-slate-500 tabular-nums"
                    >
                      {formatDE(tick, 1)}
                    </span>
                  );
                })}
              </div>

              {/* Gemeinsamer relative-Container für SVG (nur SVG-Elemente) & HTML-Overlays */}
              <div ref={plotBoxRef} className="relative min-w-0 flex-1">
                <svg
                  viewBox="0 0 800 260"
                  className="w-full h-56 block"
                  role="img"
                  aria-label="Live-Sensor-Messkurve in Promille"
                >
                  <defs>
                    <linearGradient id="sensorAreaGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#22d3ee" stopOpacity="0.35" />
                      <stop offset="100%" stopColor="#020617" stopOpacity="0" />
                    </linearGradient>
                  </defs>

                  {/* Horizontale Rasterlinien */}
                  {yTicks.map((tick) => {
                    const y = yForVal(tick);
                    return (
                      <line
                        key={tick}
                        x1={padL}
                        x2={svgW - padR}
                        y1={y}
                        y2={y}
                        stroke="#1e293b"
                        strokeWidth="1.2"
                      />
                    );
                  })}

                  {/* Referenzlinie 0,5 ‰ */}
                  {0.5 <= maxY && Number.isFinite(ref05Y) && (
                    <line
                      x1={padL}
                      x2={svgW - padR}
                      y1={ref05Y}
                      y2={ref05Y}
                      stroke="#f59e0b"
                      strokeOpacity="0.7"
                      strokeWidth="1.5"
                      strokeDasharray="7 5"
                    />
                  )}

                  {/* Widmark-Vergleichslinie */}
                  {widmarkBac > 0 && widmarkBac <= maxY && Number.isFinite(widmarkY) && (
                    <line
                      x1={padL}
                      x2={svgW - padR}
                      y1={widmarkY}
                      y2={widmarkY}
                      stroke="#38bdf8"
                      strokeOpacity="0.6"
                      strokeWidth="1.5"
                      strokeDasharray="4 4"
                    />
                  )}

                  {/* Kurvenfläche & Linie */}
                  {curveAreaPath && <path d={curveAreaPath} fill="url(#sensorAreaGrad)" />}
                  {curveLinePath && (
                    <path
                      d={curveLinePath}
                      fill="none"
                      stroke="#22d3ee"
                      strokeWidth="3"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  )}

                  {/* Live-Messpunkt als perfekter SVG-Kreis mit numerischen Guards */}
                  {livePoint && (
                    <g>
                      <circle
                        cx={livePoint.cx}
                        cy={livePoint.cy}
                        r="9"
                        fill="#22d3ee"
                        fillOpacity="0.24"
                      />
                      <circle
                        cx={livePoint.cx}
                        cy={livePoint.cy}
                        r="4.5"
                        fill="#020617"
                        stroke="#38bdf8"
                        strokeWidth="2.4"
                      />
                    </g>
                  )}
                </svg>

                {/* HTML-Overlay: 0,5 ‰ Referenz-Label */}
                {0.5 <= maxY && Number.isFinite(ref05TopPct) && (
                  <span
                    style={{
                      top: `${Math.max(10, Math.min(94, ref05TopPct))}%`,
                      right: `${plotRightInsetPct}%`,
                    }}
                    className="pointer-events-none absolute -translate-y-full rounded bg-slate-950/85 px-1.5 py-0.5 font-mono text-[10px] font-semibold leading-none text-amber-300 tabular-nums"
                  >
                    0,5 ‰
                  </span>
                )}

                {/* HTML-Overlay: Widmark-Richtwert-Label */}
                {widmarkBac > 0 && widmarkBac <= maxY && Number.isFinite(widmarkTopPct) && (
                  <span
                    style={{
                      top: `${Math.max(10, Math.min(94, widmarkTopPct))}%`,
                      left: `${plotLeftBoundPct}%`,
                    }}
                    className="pointer-events-none absolute -translate-y-full rounded bg-slate-950/85 px-1.5 py-0.5 font-mono text-[10px] font-semibold leading-none text-sky-300 tabular-nums"
                  >
                    Widmark: {formatDE(widmarkBac, 2)} ‰
                  </span>
                )}

                {/* HTML-Overlay: Leerzustand-Hinweis */}
                {validSamples.length === 0 && (
                  <div className="pointer-events-none absolute inset-0 flex items-center justify-center px-4 text-center">
                    <span className="rounded-lg border border-slate-800/80 bg-slate-950/85 px-3 py-1.5 text-xs text-slate-400">
                      „Messzyklus starten“ tippen, um die Live-Kurve zu simulieren
                    </span>
                  </div>
                )}
              </div>
            </div>

            {/* X-Achsen-Werte (Sekunden) als gestochen scharfe HTML-Leiste */}
            <div className="mt-1 flex items-center gap-2">
              <div className="w-8 shrink-0" aria-hidden="true" />
              <div className="relative h-4 min-w-0 flex-1 select-none">
                {[0, 2, 4, 6, 8, 10].map((sec) => {
                  const leftPct = toOverlayLeftPct(xForTime(sec));
                  return (
                    <span
                      key={sec}
                      style={{ left: `${leftPct}%` }}
                      className="absolute top-0 -translate-x-1/2 font-mono text-[10px] leading-none text-slate-500 tabular-nums"
                    >
                      {sec}s
                    </span>
                  );
                })}
              </div>
            </div>
          </div>
        </SensorErrorBoundary>

        {/* Simulations-Szenario Auswahl */}
        <div className="mt-3 space-y-1.5">
          <span className="text-[11px] font-medium uppercase tracking-wider text-slate-400">
            Test-Szenario wählen
          </span>
          <div className="flex flex-wrap gap-1.5">
            {SENSOR_SCENARIOS.map((item) => {
              const active = scenario === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  disabled={isRunning}
                  onClick={() => setScenario(item.id)}
                  className={`min-h-[38px] rounded-xl border px-3 py-1.5 text-xs font-medium transition-all duration-150 active:scale-95 disabled:opacity-50 ${FOCUS_RING_CLASS} ${
                    active
                      ? 'border-cyan-500/60 bg-cyan-500/20 text-cyan-100'
                      : 'border-slate-800 bg-slate-950/75 text-slate-300 hover:border-slate-700'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Steuerungs-Buttons */}
        <div className="mt-3.5 flex flex-wrap items-center gap-2">
          {!isRunning ? (
            <button
              type="button"
              onClick={handleStartCycle}
              className={`inline-flex min-h-[48px] flex-1 items-center justify-center gap-2 rounded-xl border border-cyan-500/55 bg-cyan-500/20 px-4 py-2.5 text-sm font-semibold text-cyan-100 hover:bg-cyan-500/30 sm:flex-none ${TACTILE_BTN_CLASS} ${FOCUS_RING_CLASS}`}
            >
              <svg
                className="h-4 w-4"
                viewBox="0 0 24 24"
                fill="currentColor"
                aria-hidden="true"
              >
                <path d="M8 5v14l11-7z" />
              </svg>
              <span>{cycleCompleted ? 'Erneut messen' : 'Messzyklus starten'}</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={handleAbortCycle}
              className={`inline-flex min-h-[48px] flex-1 items-center justify-center gap-2 rounded-xl border border-rose-500/50 bg-rose-500/15 px-4 py-2.5 text-sm font-semibold text-rose-200 hover:bg-rose-500/25 sm:flex-none ${TACTILE_BTN_CLASS} ${FOCUS_RING_CLASS}`}
            >
              <span>Abbrechen</span>
            </button>
          )}

          <button
            type="button"
            onClick={handleResetSensor}
            disabled={isRunning && samples.length === 0}
            className={`inline-flex min-h-[48px] items-center justify-center rounded-xl border border-slate-700/80 bg-slate-800/70 px-4 py-2.5 text-xs font-semibold text-slate-200 hover:bg-slate-800 hover:text-cyan-200 ${TACTILE_BTN_CLASS} ${FOCUS_RING_CLASS}`}
          >
            Kurve leeren
          </button>
        </div>
      </section>

      {/* ==================================================================
          2. VERGLEICHS-CARD & 3. HARDWARE-VORBEREITUNG (BLE / SERIAL)
         ================================================================== */}
      <div className="flex flex-col gap-4 lg:col-span-5">
        {/* Vergleichs-Card: Sensor vs. Widmark */}
        <section
          aria-label="Vergleich Sensorwert mit Widmark-Richtwert"
          className="vault-fade-in rounded-2xl border border-cyan-500/25 bg-slate-900/90 p-4 shadow-xl shadow-black/30 backdrop-blur-md"
          style={{ animationDelay: '60ms' }}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-sm font-semibold tracking-wide text-slate-100">
              Sensor vs. Widmark-Rechner
            </h2>
            <span
              className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${comparison.toneClass}`}
            >
              {comparison.statusLabel}
            </span>
          </div>

          <div className="mt-3 grid grid-cols-2 gap-2.5">
            <div className="rounded-xl border border-slate-800/90 bg-slate-950/75 p-3">
              <div className="text-[11px] font-medium uppercase tracking-wider text-slate-400">
                Sensor-Peak
              </div>
              <div
                className={`mt-1 font-mono text-2xl font-bold tabular-nums ${
                  measuredPeak !== null ? sensorStatus.valueClass : 'text-slate-500'
                }`}
              >
                {measuredPeak !== null ? `${formatDE(measuredPeak, 2)} ‰` : '—'}
              </div>
              <div className="mt-0.5 text-[11px] text-slate-500">
                {isRunning ? `Messung läuft (${phase})` : cycleCompleted ? 'Simulierter Peak' : 'Ausstehend'}
              </div>
            </div>

            <div className="rounded-xl border border-slate-800/90 bg-slate-950/75 p-3">
              <div className="text-[11px] font-medium uppercase tracking-wider text-slate-400">
                Widmark-Wert
              </div>
              <div className={`mt-1 font-mono text-2xl font-bold tabular-nums ${widmarkStatus.valueClass}`}>
                {formatDE(widmarkBac, 2)} ‰
              </div>
              <div className="mt-0.5 text-[11px] text-slate-500">Aktuell im Rechner</div>
            </div>
          </div>

          {comparison.hasResult && (
            <div className="mt-2.5 flex items-center justify-between rounded-xl border border-slate-800 bg-slate-950/60 px-3 py-2 text-xs">
              <span className="text-slate-400">Abweichung (Sensor − Widmark)</span>
              <span className="font-mono font-semibold text-cyan-200 tabular-nums">
                {comparison.diff >= 0 ? '+' : ''}
                {formatDE(comparison.diff, 2)} ‰
              </span>
            </div>
          )}

          <div className={`mt-3 rounded-xl border p-3 ${comparison.toneClass}`}>
            <div className="text-xs font-semibold">{comparison.headline}</div>
            <p className="mt-1 text-xs leading-relaxed opacity-90">{comparison.advice}</p>
          </div>
        </section>

        {/* Hardware-Vorbereitung: BLE / Serial mit sauberem Feature-Detection-Fallback */}
        <section
          aria-label="Hardware-Schnittstelle BLE und Serial"
          className="vault-fade-in rounded-2xl border border-slate-800/90 bg-slate-900/80 p-4"
          style={{ animationDelay: '110ms' }}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-semibold tracking-wide text-slate-100">
                Hardware-Bridge (Prototyp)
              </h2>
              <p className="text-xs text-slate-400">
                Vorbereitung für ESP32 / BLE- oder USB-Serial-Sensormodul
              </p>
            </div>
            <span className="rounded-full border border-slate-700 bg-slate-950/80 px-2 py-0.5 font-mono text-[10px] text-slate-400">
              Beta-Stub
            </span>
          </div>

          {/* Browser Feature-Detection Status */}
          <div className="mt-3 grid grid-cols-2 gap-2">
            <div className="rounded-xl border border-slate-800/90 bg-slate-950/70 px-3 py-2">
              <div className="text-[10px] uppercase tracking-wider text-slate-500">
                Web Bluetooth
              </div>
              <div
                className={`mt-0.5 text-xs font-semibold ${
                  hwSupport.hasBle ? 'text-emerald-300' : 'text-amber-300'
                }`}
              >
                {hwSupport.hasBle ? 'API erkannt' : 'Nicht verfügbar'}
              </div>
            </div>
            <div className="rounded-xl border border-slate-800/90 bg-slate-950/70 px-3 py-2">
              <div className="text-[10px] uppercase tracking-wider text-slate-500">
                Web Serial
              </div>
              <div
                className={`mt-0.5 text-xs font-semibold ${
                  hwSupport.hasSerial ? 'text-emerald-300' : 'text-amber-300'
                }`}
              >
                {hwSupport.hasSerial ? 'API erkannt' : 'Nicht verfügbar'}
              </div>
            </div>
          </div>

          {/* Optionaler Freischalt-Schalter (nur wenn mindestens eine API erkannt wurde) */}
          {hwSupport.hasAny && (
            <label className="mt-3 flex cursor-pointer items-center justify-between gap-3 rounded-xl border border-slate-800 bg-slate-950/60 px-3 py-2 text-xs text-slate-300">
              <span>Experimentelle Verbindungstasten entsperren</span>
              <input
                type="checkbox"
                checked={hwPreviewEnabled}
                onChange={(e) => {
                  setHwPreviewEnabled(e.target.checked);
                  setHwStatusMessage('');
                }}
                className="h-4 w-4 rounded accent-cyan-400"
              />
            </label>
          )}

          {/* Deaktivierter / optionaler BLE / Serial verbinden Button */}
          <div className="mt-3 flex flex-wrap gap-2">
            <button
              type="button"
              disabled={!hwSupport.hasAny || !hwPreviewEnabled}
              onClick={() => handleHardwareConnect(hwSupport.hasBle ? 'ble' : 'serial')}
              className={`inline-flex min-h-[48px] flex-1 items-center justify-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-semibold transition-all duration-200 ${FOCUS_RING_CLASS} ${
                hwSupport.hasAny && hwPreviewEnabled
                  ? `border-cyan-500/45 bg-cyan-500/15 text-cyan-100 hover:bg-cyan-500/25 ${TACTILE_BTN_CLASS}`
                  : 'cursor-not-allowed border-slate-800 bg-slate-950/60 text-slate-500'
              }`}
            >
              <svg
                className="h-4 w-4 shrink-0"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="m7 7 10 10-5 5V2l5 5L7 17" />
              </svg>
              <span>BLE / Serial verbinden</span>
            </button>
          </div>

          {/* Sauberer Feature-Detection-Fallback-Hinweis */}
          {!hwSupport.hasAny ? (
            <p className="mt-2.5 rounded-xl border border-amber-500/25 bg-amber-500/[0.07] px-3 py-2 text-[11px] leading-relaxed text-amber-200/90">
              <strong className="font-semibold text-amber-300">Fallback-Hinweis:</strong>{' '}
              Web Bluetooth und Web Serial sind in diesem Browser (oder Kontext) nicht verfügbar.
              Für echte Sensor-Hardware bitte einen Chromium-Browser (Chrome / Edge) über HTTPS oder{' '}
              <span className="font-mono">localhost</span> verwenden. Der Simulator funktioniert
              unabhängig davon vollständig offline.
            </p>
          ) : hwStatusMessage ? (
            <p
              role="status"
              className="mt-2.5 rounded-xl border border-cyan-500/30 bg-cyan-500/10 px-3 py-2 text-[11px] leading-relaxed text-cyan-100"
            >
              {hwStatusMessage}
            </p>
          ) : (
            <p className="mt-2.5 text-[11px] leading-relaxed text-slate-500">
              Hardware-Kopplung ist im Demo-Modus standardmäßig gesperrt. Aktiviere den Schalter
              oben, um die Schnittstellen-Vorschau zu testen.
            </p>
          )}
        </section>
      </div>
    </main>
  );
}

// ============================================================================
// Durchsuchbare Getränke-Datenbank (1.150+ reale, deduplizierte Einträge)
// ============================================================================

const DB_FILTER_PILLS = [
  'Alle',
  'Bier',
  'Wein',
  'Spirituosen',
  'Cocktails',
  'Longdrinks',
  'Shots',
  'Sonstiges',
];

const VOLUME_QUICK_OPTIONS = [
  { label: '4 cl', ml: 40 },
  { label: '200 ml', ml: 200 },
  { label: '250 ml', ml: 250 },
  { label: '330 ml', ml: 330 },
  { label: '500 ml', ml: 500 },
];

const DRINK_DATABASE = (() => {
  const seen = new Set();
  const list = [];

  const pushDrink = (name, category, abv, defaultMl) => {
    const clean = name.trim();
    const key = `${clean.toLowerCase()}|${category}`;
    if (!clean || seen.has(key)) return;
    seen.add(key);
    list.push({
      id: `db-${list.length + 1}`,
      name: clean,
      category,
      abv: Math.round(abv * 10) / 10,
      defaultMl,
    });
  };

  // 1. Biere (~460 Einträge: deutsche & internationale Marken + Sorten)
  const germanBeerBrands = [
    'Augustiner', 'Paulaner', 'Spaten', 'Löwenbräu', 'Hofbräu München', 'Hacker-Pschorr',
    'Tegernseer', 'Chiemseer', 'Erdinger', 'Franziskaner', 'Weihenstephaner', 'Schneider Weisse',
    'Ayinger', 'Andechser', 'Benediktiner', 'Maisel’s', 'Kulmbacher', 'Mönchshof', 'Zötler',
    'Meckatzer', 'Rothaus', 'Waldschlösschen', 'Fürstenberg', 'Alpirsbacher', 'Stuttgarter Hofbräu',
    'Dinkelacker', 'Schwaben Bräu', 'Gold Ochsen', 'Eichbaum', 'Bitburger', 'Krombacher',
    'Warsteiner', 'Veltins', 'Radeberger', 'Becks', 'Jever', 'Flensburger', 'Holsten', 'Astra',
    'König Pilsener', 'Hasseröder', 'Wernesgrüner', 'Ur-Krostitzer', 'Freiberger', 'Köstritzer',
    'Berliner Kindl', 'Berliner Pilsner', 'Schultheiss', 'Gaffel', 'Früh', 'Reissdorf', 'Sion',
    'Peters', 'Schumacher', 'Füchschen', 'Uerige', 'Bolten', 'Diebels', 'Stauder', 'Fiege',
    'Brinkhoff’s', 'DAB', 'Hövels', 'Pott’s', 'Barre', 'Herforder', 'Detmolder', 'Einbecker',
    'Wolters', 'Gilde', 'Herrenhäuser', 'Lübzer', 'Störtebeker', 'Duckstein', 'Licher',
    'Binding', 'Schmucker', 'Glaabsbräu', 'Distelhäuser', 'Keiler', 'Würzburger Hofbräu',
    'Tucher', 'Kitzmann', 'Schlenkerla', 'Mahr’s Bräu', 'Spezial Bamberg', 'Weltenburger',
    'Kneitinger', 'Kuchlbauer', 'Arcobräu', 'Aldersbacher', 'Hacklberg', 'Löwenbrauerei Passau',
    'Riegele', 'Flötzinger', 'Maxlrainer', 'Schönramer', 'Wieninger', 'König Ludwig',
  ];

  const germanBeerStyles = [
    { suffix: 'Pils', abv: 4.9, ml: 330 },
    { suffix: 'Helles', abv: 5.1, ml: 500 },
    { suffix: 'Weißbier Hell', abv: 5.3, ml: 500 },
    { suffix: 'Dunkel', abv: 5.2, ml: 500 },
    { suffix: 'Export', abv: 5.4, ml: 500 },
    { suffix: 'Radler', abv: 2.5, ml: 500 },
  ];

  germanBeerBrands.forEach((brand, idx) => {
    // Jede Marke bekommt 3-4 realistische Sorten
    pushDrink(`${brand} ${germanBeerStyles[0].suffix}`, 'Bier', 4.8 + (idx % 4) * 0.1, 330);
    pushDrink(`${brand} ${germanBeerStyles[1].suffix}`, 'Bier', 5.0 + (idx % 3) * 0.1, 500);
    pushDrink(`${brand} ${germanBeerStyles[idx % 2 === 0 ? 2 : 3].suffix}`, 'Bier', 5.2 + (idx % 3) * 0.1, 500);
    if (idx % 2 === 0) {
      pushDrink(`${brand} ${germanBeerStyles[5].suffix}`, 'Bier', 2.5, 500);
    } else {
      pushDrink(`${brand} ${germanBeerStyles[4].suffix}`, 'Bier', 5.4, 500);
    }
  });

  const internationalBeers = [
    ['Heineken Lager', 5.0, 330], ['Corona Extra', 4.5, 355], ['Budweiser Budvar', 5.0, 500],
    ['Pilsner Urquell', 4.4, 500], ['Staropramen Premium', 5.0, 500], ['Kozel Dark', 3.8, 500],
    ['Kozel Premium Lager', 4.6, 500], ['Guinness Draught', 4.2, 440], ['Kilkenny Irish Red', 4.3, 440],
    ['Murphy’s Irish Stout', 4.0, 440], ['Stella Artois', 5.0, 330], ['Leffe Blonde', 6.6, 330],
    ['Leffe Brune', 6.5, 330], ['Duvel Belgian Golden Ale', 8.5, 330], ['Chimay Blue', 9.0, 330],
    ['Chimay Red', 7.0, 330], ['La Chouffe Blonde', 8.0, 330], ['Hoegaarden Witbier', 4.9, 330],
    ['Delirium Tremens', 8.5, 330], ['Orval Trappist', 6.2, 330], ['Westmalle Tripel', 9.5, 330],
    ['Karmeliet Tripel', 8.4, 330], ['Carlsberg Pilsner', 5.0, 330], ['Tuborg Green', 4.6, 330],
    ['Peroni Nastro Azzurro', 5.1, 330], ['Birra Moretti', 4.6, 330], ['Ichnusa Non Filtrata', 5.0, 330],
    ['Estrella Damm', 5.4, 330], ['San Miguel Especial', 5.4, 330], ['Mahou Cinco Estrellas', 5.5, 330],
    ['Alhambra Reserva 1925', 6.4, 330], ['Super Bock', 5.2, 330], ['Sagres Branca', 5.0, 330],
    ['Kronenbourg 1664', 5.0, 330], ['1664 Blanc', 5.0, 330], ['Desperados Original', 5.9, 330],
    ['Desperados Lime', 3.0, 330], ['Asahi Super Dry', 5.2, 330], ['Kirin Ichiban', 5.0, 330],
    ['Sapporo Premium', 4.9, 330], ['Tsingtao Lager', 4.7, 330], ['Singha Lager', 5.0, 330],
    ['Chang Classic', 5.0, 330], ['Tiger Beer', 5.0, 330], ['Modelo Especial', 4.4, 355],
    ['Negra Modelo', 5.4, 355], ['Sol Lager', 4.5, 330], ['Efes Pilsener', 5.0, 500],
    ['Mythos Hellenic Lager', 4.7, 330], ['Tyskie Gronie', 5.2, 500], ['Żywiec Lager', 5.6, 500],
    ['Lech Premium', 5.0, 500], ['Gösser Märzen', 5.2, 500], ['Gösser NaturRadler', 2.0, 500],
    ['Stiegl Goldbräu', 5.0, 500], ['Ottakringer Helles', 5.2, 500], ['Puntigamer', 5.1, 500],
    ['Zipfer Urtyp', 5.4, 500], ['Feldschlösschen Original', 4.8, 500], ['Quöllfrisch Hell', 4.8, 330],
    ['BrewDog Punk IPA', 5.4, 330], ['BrewDog Elvis Juice', 6.5, 330], ['BrewDog Hazy Jane', 5.0, 330],
    ['Sierra Nevada Pale Ale', 5.6, 355], ['Lagunitas IPA', 6.2, 355], ['Stone IPA', 6.9, 355],
    ['Goose Island IPA', 5.9, 355], ['Brooklyn Lager', 5.2, 355], ['Samuel Adams Boston Lager', 5.0, 355],
    ['Ratsherrn Pilsener', 4.9, 330], ['Ratsherrn Coast Guard IPA', 6.3, 330], ['Crew Republic Drunken Sailor IPA', 6.4, 330],
    ['Crew Republic Foundation 11', 5.6, 330], ['Maisel & Friends Pale Ale', 5.2, 330], ['Maisel & Friends IPA', 6.3, 330],
    ['BRLO Pale Ale', 6.0, 330], ['BRLO Helles', 5.0, 330], ['Kehrwieder Prototyp', 5.9, 330],
    ['Tilmans Das Helle', 5.1, 500], ['Giesinger Erhellung', 5.3, 500], ['Schöfferhofer Grapefruit', 2.5, 330],
    ['Krombacher Alkoholfrei', 0.0, 500], ['Erdinger Alkoholfrei', 0.4, 500], ['Paulaner Weißbier 0,0%', 0.0, 500],
    ['Augustiner Maximator Doppelbock', 7.5, 500], ['Paulaner Salvator Doppelbock', 7.9, 500],
    ['Ayinger Celebrator Doppelbock', 6.7, 330], ['Schneider Aventinus Tap 6', 8.2, 500],
    ['Andechser Doppelbock Dunkel', 7.1, 500], ['Weihenstephaner Vitus Weizenbock', 7.7, 500],
  ];
  internationalBeers.forEach(([n, a, ml]) => pushDrink(n, 'Bier', a, ml));

  // 2. Weine & Schaumweine (~210 Einträge)
  const wineVarietals = [
    ['Riesling Trocken', 12.0], ['Riesling Kabinett', 9.5], ['Riesling Spätlese', 11.0],
    ['Grauburgunder Trocken', 13.0], ['Weißburgunder Trocken', 12.5], ['Silvaner Trocken', 12.0],
    ['Müller-Thurgau', 11.5], ['Scheurebe', 11.5], ['Gewürztraminer', 12.5],
    ['Sauvignon Blanc', 12.5], ['Chardonnay', 13.0], ['Pinot Grigio', 12.0],
    ['Grüner Veltliner', 12.5], ['Lugana DOC', 12.5], ['Verdejo Rueda', 13.0],
    ['Albariño Rías Baixas', 12.5], ['Chenin Blanc', 12.5], ['Viognier', 13.5],
    ['Spätburgunder (Pinot Noir)', 13.0], ['Dornfelder Trocken', 12.0], ['Lemberger', 13.0],
    ['Trollinger', 11.5], ['Cabernet Sauvignon', 13.8], ['Merlot', 13.5],
    ['Syrah / Shiraz', 14.0], ['Primitivo di Manduria', 14.5], ['Negroamaro', 13.5],
    ['Chianti Classico', 13.5], ['Barolo DOCG', 14.0], ['Brunello di Montalcino', 14.5],
    ['Montepulciano d’Abruzzo', 13.0], ['Amarone della Valpolicella', 15.5], ['Valpolicella Ripasso', 13.5],
    ['Tempranillo Rioja Crianza', 13.5], ['Rioja Reserva', 14.0], ['Ribera del Duero', 14.5],
    ['Garnacha / Grenache', 14.0], ['Malbec Mendoza', 14.0], ['Carmenère Chile', 13.5],
    ['Zinfandel Kalifornien', 14.5], ['Blaufränkisch', 13.0], ['Zweigelt', 13.0],
    ['Côtes du Rhône Rouge', 13.5], ['Bordeaux Supérieur', 13.5], ['Beaujolais Nouveau', 12.5],
    ['Rosé Trocken', 12.0], ['Provence Rosé', 12.5], ['Weißherbst Rosé', 11.5],
    ['Bardolino Chiaretto', 12.0], ['Sancerre Blanc', 13.0], ['Chablis AOC', 12.5],
  ];

  const wineRegions = [
    'Mosel', 'Rheingau', 'Pfalz', 'Baden', 'Franken', 'Rheinhessen', 'Nahe', 'Württemberg',
    'Südtirol', 'Toskana', 'Piemont', 'Venetien', 'Wachau', 'Steiermark', 'Elsass', 'Loire',
  ];

  wineVarietals.forEach(([name, abv]) => pushDrink(name, 'Wein', abv, 200));
  wineRegions.forEach((region, idx) => {
    pushDrink(`Riesling ${region}`, 'Wein', 12.0 + (idx % 2) * 0.5, 200);
    pushDrink(`Grauburgunder ${region}`, 'Wein', 12.5 + (idx % 2) * 0.5, 200);
    pushDrink(`Weißburgunder ${region}`, 'Wein', 12.5, 200);
    pushDrink(`Spätburgunder ${region}`, 'Wein', 13.0 + (idx % 2) * 0.5, 200);
    pushDrink(`Rosé ${region}`, 'Wein', 12.0, 200);
    pushDrink(`Winzersekt Brut ${region}`, 'Wein', 12.0, 100);
  });

  const sparklingAndFortified = [
    ['Prosecco Spumante Brut', 11.0, 100], ['Prosecco Frizzante', 10.5, 100],
    ['Moët & Chandon Impérial Champagner', 12.0, 100], ['Veuve Clicquot Brut', 12.0, 100],
    ['Dom Pérignon Vintage', 12.5, 100], ['Ruinart Blanc de Blancs', 12.5, 100],
    ['Taittinger Brut Réserve', 12.5, 100], ['Bollinger Special Cuvée', 12.0, 100],
    ['Rotkäppchen Sekt Trocken', 11.0, 100], ['Rotkäppchen Sekt Halbtrocken', 11.0, 100],
    ['Freixenet Carta Nevada Cava', 11.5, 100], ['Freixenet Cordon Negro Cava', 11.5, 100],
    ['Henkell Trocken Sekt', 11.5, 100], ['Mumm Dry Sekt', 11.0, 100],
    ['Fürst von Metternich Riesling Sekt', 12.5, 100], ['Crémant d’Alsace Brut', 12.0, 100],
    ['Crémant de Loire', 12.5, 100], ['Franciacorta Brut', 12.5, 100],
    ['Lambrusco Amabile', 8.0, 200], ['Moscato d’Asti', 5.5, 150],
    ['Weißweinschorle (50/50)', 6.0, 300], ['Rotweinschorle (50/50)', 6.5, 300],
    ['Roséschorle', 6.0, 300], ['Glühwein Rot', 10.0, 200], ['Glühwein Weiß', 9.5, 200],
    ['Glühwein mit Schuss (Rum)', 14.5, 200], ['Sangria Klassisch', 7.0, 250],
    ['Portwein Ruby', 19.5, 60], ['Portwein Tawny', 20.0, 60], ['Sherry Fino', 15.0, 60],
    ['Sherry Pedro Ximénez', 17.0, 60], ['Madeira Medium Dry', 19.0, 60],
    ['Martini Bianco', 15.0, 80], ['Martini Rosso', 15.0, 80], ['Martini Extra Dry', 15.0, 80],
    ['Lillet Blanc', 17.0, 80], ['Lillet Rosé', 17.0, 80], ['Sake Junmai', 15.0, 100],
    ['Sake Daiginjo', 16.0, 100], ['Federweißer', 6.5, 250], ['Apfelwein / Ebbelwoi', 5.5, 300],
    ['Apfelwein Gespritzter (Sauer)', 3.8, 300],
  ];
  sparklingAndFortified.forEach(([n, a, ml]) => pushDrink(n, 'Wein', a, ml));

  // 3. Spirituosen (~200 Einträge: Gin, Vodka, Whiskey, Rum, Tequila, Brandy, Obstler)
  const spiritsList = [
    // Gin
    ['Tanqueray London Dry Gin', 43.1], ['Tanqueray No. Ten', 47.3], ['Bombay Sapphire Gin', 40.0],
    ['Hendrick’s Gin', 44.0], ['Monkey 47 Schwarzwald Dry Gin', 47.0], ['Gordon’s London Dry Gin', 37.5],
    ['Gordon’s Pink Gin', 37.5], ['Beefeater London Dry Gin', 40.0], ['The Botanist Islay Dry Gin', 46.0],
    ['Gin Mare Mediterranean', 42.7], ['Malfy Gin Con Limone', 41.0], ['Malfy Gin Rosa', 41.0],
    ['Sipsmith London Dry Gin', 41.6], ['Roku Japanese Craft Gin', 43.0], ['Brockmans Gin', 40.0],
    ['Siegfried Rheinland Dry Gin', 41.0], ['Ferdinand’s Saar Dry Gin', 44.0], ['Windspiel Premium Dry Gin', 47.0],
    ['Duke Munich Dry Gin', 45.0], ['Knut Hansen Dry Gin', 42.0], ['Berlin Brandstifter Dry Gin', 43.3],
    ['Needle Blackforest Gin', 40.0], ['Bulldog London Dry Gin', 40.0], ['Plymouth Gin Original', 41.2],
    ['Hayman’s Old Tom Gin', 41.4], ['Ophir Oriental Spiced Gin', 42.5], ['Nordés Atlantic Galician Gin', 40.0],
    ['Whitley Neill Rhubarb & Ginger', 43.0], ['Aviation American Gin', 42.0], ['Silent Pool Gin', 43.0],
    // Vodka
    ['Absolut Vodka Original', 40.0], ['Absolut Citron', 40.0], ['Absolut Raspberri', 38.0],
    ['Smirnoff Red Label', 37.5], ['Grey Goose Vodka', 40.0], ['Belvedere Vodka', 40.0],
    ['Beluga Noble Vodka', 40.0], ['Cîroc Vodka', 40.0], ['Ketel One Vodka', 40.0],
    ['Stolichnaya Vodka', 40.0], ['Russian Standard Original', 40.0], ['Finlandia Vodka', 40.0],
    ['Skyy Vodka', 40.0], ['Three Sixty Vodka', 37.5], ['Wodka Gorbatschow', 37.5],
    ['Puschkin Vodka', 37.5], ['Moskovskaya Osobaya', 38.0], ['Żubrówka Bison Grass', 37.5],
    ['Chopin Potato Vodka', 40.0], ['Tito’s Handmade Vodka', 40.0], ['Reyka Icelandic Vodka', 40.0],
    ['Crystal Head Vodka', 40.0], ['Nemiroff Honey Pepper', 40.0], ['Parliament Vodka', 40.0],
    // Whiskey / Whisky
    ['Jack Daniel’s Old No. 7', 40.0], ['Jack Daniel’s Gentleman Jack', 40.0], ['Jack Daniel’s Single Barrel', 45.0],
    ['Jack Daniel’s Tennessee Honey', 35.0], ['Jack Daniel’s Tennessee Fire', 35.0],
    ['Jim Beam White Label Bourbon', 40.0], ['Jim Beam Black', 43.0], ['Jim Beam Double Oak', 43.0],
    ['Maker’s Mark Bourbon', 45.0], ['Woodford Reserve Bourbon', 43.2], ['Bulleit Bourbon', 45.0],
    ['Bulleit Rye Whiskey', 45.0], ['Wild Turkey 101 Bourbon', 50.5], ['Four Roses Small Batch', 45.0],
    ['Knob Creek 9 Years', 50.0], ['Buffalo Trace Bourbon', 40.0], ['Blanton’s Original Single Barrel', 46.5],
    ['Jameson Irish Whiskey', 40.0], ['Jameson Black Barrel', 40.0], ['Tullamore D.E.W.', 40.0],
    ['Bushmills Original', 40.0], ['Bushmills 10 Years Single Malt', 40.0], ['Redbreast 12 Years', 40.0],
    ['Connemara Peated Single Malt', 40.0], ['Teeling Small Batch', 46.0],
    ['Johnnie Walker Red Label', 40.0], ['Johnnie Walker Black Label', 40.0], ['Johnnie Walker Double Black', 40.0],
    ['Johnnie Walker Blue Label', 40.0], ['Ballantine’s Finest', 40.0], ['Chivas Regal 12 Years', 40.0],
    ['Chivas Regal 18 Years', 40.0], ['Famous Grouse Scotch', 40.0], ['Monkey Shoulder Blended Malt', 40.0],
    ['Glenfiddich 12 Years', 40.0], ['Glenfiddich 15 Years Solera', 40.0], ['Glenfiddich 18 Years', 40.0],
    ['Glenlivet 12 Years', 40.0], ['Macallan 12 Years Double Cask', 40.0], ['Glenmorangie Original 10Y', 40.0],
    ['Lagavulin 16 Years Islay', 43.0], ['Laphroaig 10 Years', 40.0], ['Ardbeg 10 Years', 46.0],
    ['Talisker 10 Years Skye', 45.8], ['Bowmore 12 Years', 40.0], ['Highland Park 12 Years', 40.0],
    ['Oban 14 Years', 43.0], ['Dalwhinnie 15 Years', 43.0], ['Aberlour 12 Years', 40.0],
    ['Balvenie 12 Years DoubleWood', 40.0], ['Springbank 10 Years', 46.0], ['Bunnahabhain 12 Years', 46.3],
    ['Hibiki Japanese Harmony', 43.0], ['Yamazaki 12 Years', 43.0], ['Nikka From The Barrel', 51.4],
    ['Slyrs Bavarian Single Malt', 43.0], ['St. Kilian Classic', 46.0], ['Canadian Club', 40.0],
    // Rum
    ['Havana Club 3 Años', 40.0], ['Havana Club Añejo Especial', 40.0], ['Havana Club 7 Años', 40.0],
    ['Bacardi Carta Blanca', 37.5], ['Bacardi Carta Negra', 40.0], ['Bacardi Spiced', 35.0],
    ['Captain Morgan Original Spiced Gold', 35.0], ['Captain Morgan Dark Rum', 40.0],
    ['Botucal (Diplomático) Reserva Exclusiva', 40.0], ['Ron Zacapa Centenario 23', 40.0],
    ['Don Papa Rum', 40.0], ['Plantation XO 20th Anniversary', 40.0], ['Plantation 3 Stars', 41.2],
    ['Kraken Black Spiced Rum', 40.0], ['Sailor Jerry Spiced Rum', 40.0], ['Bumbu Original Rum', 40.0],
    ['Appleton Estate Signature', 40.0], ['Mount Gay Eclipse Rum', 40.0], ['Myers’s Original Dark', 40.0],
    ['Brugal Añejo', 38.0], ['Flor de Caña 12 Años', 40.0], ['El Dorado 12 Years', 40.0],
    ['Pyrat XO Reserve', 40.0], ['Pott Rum 40%', 40.0], ['Pott Rum 54%', 54.0], ['Stroh 80 Inländer Rum', 80.0],
    ['Cachaça 51', 40.0], ['Pitú Cachaça', 40.0], ['Ypióca Prata Cachaça', 38.0],
    // Tequila & Mezcal
    ['Sierra Tequila Silver', 38.0], ['Sierra Tequila Reposado', 38.0], ['Jose Cuervo Especial Silver', 38.0],
    ['Jose Cuervo Especial Gold', 38.0], ['Patrón Silver Tequila', 40.0], ['Patrón Reposado', 40.0],
    ['Don Julio Blanco', 38.0], ['Don Julio Reposado', 38.0], ['Don Julio 1942 Añejo', 38.0],
    ['Olmeca Altos Plata', 38.0], ['Espolòn Blanco', 40.0], ['Casamigos Blanco', 40.0],
    ['1800 Reposado Tequila', 38.0], ['Rooster Rojo Blanco', 38.0], ['Del Maguey Vida Mezcal', 42.0],
    ['Montelobos Espadín Mezcal', 43.2], ['Ojo de Tigre Mezcal', 40.0],
    // Cognac, Brandy, Obstler, Korn, Aquavit, Ouzo, Grappa
    ['Hennessy Very Special Cognac', 40.0], ['Hennessy VSOP', 40.0], ['Rémy Martin VSOP', 40.0],
    ['Courvoisier VS Cognac', 40.0], ['Martell VS Single Distillery', 40.0], ['Asbach Uralt Weinbrand', 38.0],
    ['Chantré Weinbrand', 36.0], ['Metaxa 5 Sterne', 38.0], ['Metaxa 7 Sterne', 40.0],
    ['Cardenal Mendoza Brandy', 40.0], ['Osborne Veterano', 30.0], ['Carlos I Solera Gran Reserva', 40.0],
    ['Calvados Boulard Grand Solage', 40.0], ['Père Magloire Calvados', 40.0],
    ['Grappa Nonino Vendemmia', 40.0], ['Grappa Poli Sarpa', 40.0], ['Grappa Julia', 38.0],
    ['Ouzo 12', 38.0], ['Ouzo Plomari', 40.0], ['Tsipouro Ohne Anis', 40.0],
    ['Yeni Rakı', 45.0], ['Tekirdağ Rakısı Gold', 45.0], ['Pernod Anis', 40.0], ['Ricard Pastis', 45.0],
    ['Absinth 66%', 66.0], ['Absinth Pernod 68%', 68.0], ['Korn Nordhäuser Doppelkorn', 38.0],
    ['Berentzen Korn', 32.0], ['Oldesloer Weizenkorn', 32.0], ['Sasse Lagerkorn', 39.0],
    ['Linie Aquavit', 41.5], ['Aalborg Jubiläums Akvavit', 40.0], ['Malteserkreuz Aquavit', 40.0],
    ['Bommerlunder Aquavit', 38.0], ['Schladerer Williams-Birne', 40.0], ['Schladerer Himbeergeist', 40.0],
    ['Schladerer Kirschwasser', 42.0], ['Prinz Alte Marille', 41.0], ['Prinz Alte Haselnuss', 41.0],
    ['Prinz Alte Williams-Christ-Birne', 41.0], ['Ziegler Wildkirsch', 43.0], ['Lantenhammer Williamsbrand', 42.0],
    ['Obstler Klassisch', 40.0], ['Slivovitz Pflaumenbrand', 40.0], ['Pisco Barsol Quebranta', 41.3],
  ];
  spiritsList.forEach(([n, a]) => pushDrink(n, 'Spirituosen', a, 40));

  // 4. Cocktails (~110 Einträge)
  const cocktailsList = [
    ['Mojito', 10.5, 250], ['Caipirinha', 14.0, 220], ['Piña Colada', 11.0, 280],
    ['Sex on the Beach', 9.5, 280], ['Long Island Iced Tea', 19.0, 300], ['Margarita Classic', 18.0, 150],
    ['Strawberry Margarita', 13.0, 200], ['Daiquiri Classic', 19.0, 130], ['Strawberry Daiquiri', 12.5, 220],
    ['Cosmopolitan', 17.0, 140], ['Mai Tai', 16.5, 220], ['Zombie Cocktail', 20.5, 280],
    ['Tequila Sunrise', 10.0, 260], ['Swimming Pool', 11.0, 280], ['Blue Lagoon', 11.5, 250],
    ['Touch Down', 10.5, 260], ['Planter’s Punch', 12.0, 260], ['Hurricane', 15.0, 280],
    ['Bahama Mama', 13.0, 260], ['Singapore Sling', 12.5, 250], ['Negroni', 24.0, 110],
    ['Boulevardier', 25.0, 110], ['Old Fashioned', 30.0, 100], ['Manhattan', 27.0, 110],
    ['Dry Martini', 28.0, 110], ['Dirty Martini', 26.0, 110], ['Vodka Martini', 28.0, 110],
    ['Espresso Martini', 17.5, 140], ['Pornstar Martini', 14.5, 150], ['Whiskey Sour', 16.5, 150],
    ['Amaretto Sour', 13.5, 160], ['Gin Sour', 16.0, 150], ['Pisco Sour', 16.5, 150],
    ['New York Sour', 15.5, 160], ['Vodka Sour', 15.5, 150], ['Midori Sour', 11.5, 170],
    ['Moscow Mule', 10.5, 250], ['London Mule', 10.5, 250], ['Munich Mule', 10.5, 250],
    ['Kentucky Mule', 11.0, 250], ['Mexican Mule', 10.5, 250], ['Dark ’n’ Stormy', 11.0, 250],
    ['Gin Basil Smash', 17.0, 140], ['Bramble', 16.0, 150], ['Tom Collins', 10.5, 250],
    ['John Collins', 10.5, 250], ['French 75', 14.0, 160], ['Aviation', 20.0, 120],
    ['Last Word', 24.0, 110], ['Gimlet', 20.0, 120], ['Bee’s Knees', 18.0, 130],
    ['Clover Club', 16.0, 140], ['Southside', 17.0, 130], ['Paloma', 10.5, 250],
    ['White Russian', 15.5, 180], ['Black Russian', 24.0, 120], ['Bloody Mary', 10.0, 250],
    ['Mint Julep', 22.0, 140], ['Sazerac', 30.0, 100], ['Sidecar', 22.0, 120],
    ['Vesper Martini', 29.0, 110], ['Paper Plane', 22.0, 120], ['Penicillin', 19.0, 130],
    ['Gold Rush', 21.0, 130], ['Hemingway Daiquiri', 18.5, 140], ['Painkiller', 14.0, 240],
    ['Jungle Bird', 14.5, 200], ['Clover Club Raspberry', 15.5, 140], ['Bellini', 7.5, 180],
    ['Rossini', 7.5, 180], ['Mimosa', 6.5, 180], ['Kir Royal', 11.5, 140],
    ['Aperol Spritz', 8.5, 220], ['Hugo Spritz', 7.0, 220], ['Lillet Wild Berry', 8.0, 220],
    ['Campari Spritz', 9.5, 220], ['Limoncello Spritz', 9.0, 220], ['Sarti Spritz', 8.0, 220],
    ['St-Germain Spritz', 8.5, 220], ['Veneziano Spritz', 8.5, 220], ['Americano', 11.0, 180],
    ['Garibaldi', 9.5, 200], ['Negroni Sbagliato', 14.0, 160], ['Sea Breeze', 9.5, 250],
    ['Bay Breeze', 9.5, 250], ['Harvey Wallbanger', 11.5, 240], ['Tequila Sunset', 10.0, 250],
    ['Caipiroska', 14.0, 220], ['Caipirissima', 14.0, 220], ['Ipanema (mit Rum)', 10.0, 250],
    ['B52 Cocktail', 24.0, 90], ['Grasshopper', 16.0, 130], ['Brandy Alexander', 19.0, 130],
    ['Rusty Nail', 28.0, 100], ['Godfather', 27.0, 100], ['Corpse Reviver No. 2', 20.0, 120],
    ['Martinez', 26.0, 110], ['Hankypanky', 25.0, 110], ['Rob Roy', 26.0, 110],
    ['Lynchburg Lemonade', 10.5, 260], ['Alabama Slammer', 12.5, 220], ['Woo Woo', 10.5, 240],
    ['Blue Hawaiian', 12.0, 260], ['Chi Chi', 11.5, 260], ['El Diablo', 11.5, 230],
    ['Mezcal Negroni', 24.0, 110], ['Tommy’s Margarita', 18.0, 150], ['Vieux Carré', 27.0, 110],
    ['Ramos Gin Fizz', 11.5, 240], ['Aperol Sour', 10.0, 180],
  ];
  cocktailsList.forEach(([n, a, ml]) => pushDrink(n, 'Cocktails', a, ml));

  // 5. Longdrinks (~85 Einträge)
  const longdrinksList = [
    ['Gin Tonic (4 cl)', 8.0, 250], ['Gin Tonic Stark (6 cl)', 11.0, 250], ['Gin Tonic Mediterranean', 8.5, 250],
    ['Pink Gin Tonic', 7.5, 250], ['Vodka Lemon', 8.0, 250], ['Vodka Energy (Bull)', 8.0, 250],
    ['Vodka Orange (Screwdriver)', 8.0, 250], ['Vodka Tonic', 8.0, 250], ['Vodka Cranberry', 8.0, 250],
    ['Vodka Maracuja', 8.0, 250], ['Vodka Soda (Skinny Bitch)', 8.0, 250], ['Vodka Ginger Ale', 8.0, 250],
    ['Vodka Mate', 7.5, 280], ['Vodka Apfel', 8.0, 250], ['Vodka Kirsch', 8.0, 250],
    ['Cuba Libre (Rum Cola Limette)', 8.0, 250], ['Rum Cola (4 cl)', 8.0, 250], ['Rum Cola Stark (6 cl)', 11.0, 250],
    ['Captain Morgan Cola', 7.0, 250], ['Havana Cola', 8.0, 250], ['Bacardi Cola', 7.5, 250],
    ['Bacardi Razz Sprite', 6.5, 250], ['Malibu Ananas', 5.0, 250], ['Malibu Maracuja', 5.0, 250],
    ['Malibu Cola', 5.0, 250], ['Malibu Orange', 5.0, 250], ['Jacky Cola (Jack Daniel’s Cola)', 8.0, 250],
    ['Jacky Cola Stark', 11.0, 250], ['Jim Beam Cola', 8.0, 250], ['Whiskey Ginger Ale', 8.0, 250],
    ['Whiskey Soda (Highball)', 8.0, 250], ['Jameson Ginger & Lime', 8.0, 250], ['Southern Comfort Ginger Ale', 7.0, 250],
    ['Southern Comfort Cola', 7.0, 250], ['Jägermeister Energy (Flying Hirsch)', 7.5, 250],
    ['Jägermeister Cola', 7.0, 250], ['Jägermeister Ginger Beer', 7.0, 250], ['Jägermeister Orange', 7.0, 250],
    ['Korn Cola (KoCo)', 7.5, 250], ['Korn Fanta (Fanta Korn)', 7.5, 250], ['Korn Sprite', 7.5, 250],
    ['Korn Eistee', 7.5, 250], ['Asbach Cola (Rüscherl)', 7.5, 250], ['Weinbrand Cola', 7.5, 250],
    ['Campari Orange', 6.5, 250], ['Campari Soda', 8.0, 180], ['Campari Tonic', 6.5, 250],
    ['Aperol Soda', 5.0, 220], ['Aperol Orange', 4.5, 250], ['Ramazzotti Ginger Ale', 6.5, 250],
    ['Ramazzotti Rosato Tonic', 5.5, 250], ['Amaretto Apfelsaft', 6.0, 250], ['Amaretto Kirsch', 6.0, 250],
    ['Amaretto Cola', 6.0, 250], ['Batida de Côco Kirsch', 4.5, 250], ['Batida de Côco Maracuja', 4.5, 250],
    ['43er mit Milch (Licor 43 Milch)', 7.5, 220], ['43er Maracuja', 7.0, 250], ['43er Tonic', 7.0, 250],
    ['43er Espresso (Carajillo)', 12.0, 140], ['Baileys on Ice', 17.0, 80], ['Baileys Milch', 6.0, 220],
    ['Pimm’s Cup', 6.5, 280], ['Pernod Cola', 8.0, 250], ['Ouzo Sprite', 7.5, 250],
    ['Tequila Ginger Ale', 7.5, 250], ['Tequila Grapefruit', 7.5, 250], ['Tequila Tonic', 7.5, 250],
    ['Mezcal Tonic', 8.5, 250], ['Sloe Gin Tonic', 6.5, 250], ['Lillet Tonic', 6.0, 220],
    ['Martini Fiero & Tonic', 6.5, 220], ['Cointreau Fizz', 9.0, 220], ['Pfeffi Cola', 4.5, 250],
    ['Berliner Luft Sprite', 4.5, 250], ['Eierlikör Fanta', 5.0, 250], ['Kahlúa Milch', 6.0, 220],
    ['Frangelico Ginger Ale', 5.0, 250], ['Midori Lemon', 5.5, 250], ['Chambord Soda', 5.0, 220],
    ['Tschunk (Rum Mate Limette)', 7.5, 280], ['Kalimotxo (Rotwein Cola)', 6.0, 300],
    ['Goaßmaß (Dunkel, Cola, Kirschlikör)', 5.5, 500], ['Schneemaß', 8.5, 500],
  ];
  longdrinksList.forEach(([n, a, ml]) => pushDrink(n, 'Longdrinks', a, ml));

  // 6. Shots (~90 Einträge)
  const shotsList = [
    ['Jägermeister Shot (2 cl)', 35.0, 20], ['Jägermeister Shot (4 cl)', 35.0, 40],
    ['Jägermeister Manifest', 38.0, 40], ['Jägermeister Scharf', 33.0, 20],
    ['Berliner Luft Pfefferminzlikör', 18.0, 20], ['Berliner Luft Schoko', 18.0, 20],
    ['Berliner Luft Glitter', 18.0, 20], ['Pfeffi Nordbrand', 18.0, 20],
    ['Kleiner Feigling Original', 20.0, 20], ['Kleiner Feigling Coco Biscuit', 15.0, 20],
    ['Kleiner Feigling Erdbeer Colada', 15.0, 20], ['Kleiner Feigling Kirsch-Banane', 15.0, 20],
    ['Klopfer Pfläumchen', 15.0, 20], ['Klopfer Sahne', 17.0, 20], ['Klopfer Saurer Apfel', 16.0, 20],
    ['Berentzen Saurer Apfel', 16.0, 20], ['Berentzen Wildkirsch', 16.0, 20],
    ['Berentzen Waldfrucht', 16.0, 20], ['Berentzen Hofkorn', 32.0, 20],
    ['Ficken Partyschnaps', 15.0, 20], ['Mexikaner Shot', 15.0, 20], ['Mexikaner Extra Scharf', 18.0, 20],
    ['B52 Shot (Kahlúa, Baileys, Grand Marnier)', 24.0, 40], ['Kamikaze Shot', 24.0, 40],
    ['Tequila Silver Shot (Salz & Zitrone)', 38.0, 20], ['Tequila Gold Shot (Zimt & Orange)', 38.0, 20],
    ['Sambuca Molinari Shot', 40.0, 20], ['Sambuca Ramazzotti', 38.0, 20],
    ['Ramazzotti Amaro Shot', 30.0, 40], ['Averna Amaro Siciliano', 29.0, 40],
    ['Fernet-Branca', 39.0, 20], ['Branca Menta', 28.0, 20], ['Underberg Kräuterbitter', 44.0, 20],
    ['Killepitsch Kräuterlikör', 42.0, 20], ['Kuemmerling Kräuterlikör', 35.0, 20],
    ['Wurzelpeter Kräuterlikör', 30.0, 20], ['Schierker Feuerstein', 35.0, 20],
    ['Scharlachberg Meisterbrand', 36.0, 20], ['Unicum Zwack', 40.0, 20],
    ['Becherovka Kräuterlikör', 38.0, 20], ['Gammel Dansk', 38.0, 20],
    ['Wodka Melone Shot', 18.0, 20], ['Wodka Ahoi Shot', 37.5, 20],
    ['Fireball Cinnamon Whisky Shot', 33.0, 20], ['Southern Comfort Shot', 35.0, 20],
    ['Licor 43 Mini-Shot', 31.0, 20], ['Limoncello Shot', 30.0, 20],
    ['Amaretto Disaronno Shot', 28.0, 20], ['Frangelico Haselnuss Shot', 20.0, 20],
    ['Baileys Original Shot', 17.0, 40], ['Eierlikör Verpoorten Shot', 20.0, 20],
    ['Bärenfang Honiglikör', 33.0, 20], ['Kümmerling Pfefferminz', 21.0, 20],
    ['Ouzo Shot', 38.0, 20], ['Grappa Shot', 40.0, 20], ['Williams Birne Shot', 40.0, 20],
    ['Haselnuss Schnaps Shot', 35.0, 20], ['Marillen Schnaps Shot', 40.0, 20],
    ['Zirbenschnaps Shot', 35.0, 20], ['Enzian Gebirgsschnaps', 40.0, 20],
    ['Blutwurz Likör', 50.0, 20], ['Bärwurz Bayerischer Wald', 40.0, 20],
    ['Kruškovac Birnenlikör', 25.0, 20], ['Pelinkovac Kräuterlikör', 28.0, 20],
    ['Baby Guinness Shot', 19.0, 40], ['Blowjob Shot', 16.0, 40], ['Orgasmus Shot', 18.0, 40],
    ['Slippery Nipple Shot', 28.0, 40], ['Jägerbomb (Shot + Energy)', 10.0, 150],
    ['U-Boot (Bier + Korn Shot)', 7.5, 350], ['Flaming Lamborghini', 28.0, 60],
    ['Brain Hemorrhage Shot', 16.0, 40], ['Lemon Drop Shot', 26.0, 40],
    ['Green Tea Shot (Jameson/Pfirsich)', 18.0, 40], ['Red Headed Slut Shot', 19.0, 40],
    ['Korn Shot (2 cl)', 32.0, 20], ['Doppelkorn Shot (2 cl)', 38.0, 20],
    ['Vodka Shot (2 cl)', 40.0, 20], ['Vodka Shot (4 cl)', 40.0, 40],
    ['Rum Shot (2 cl)', 40.0, 20], ['Whiskey Shot (2 cl)', 40.0, 20],
    ['Dooley’s Toffee Shot', 17.0, 20], ['Sheridan’s Coffee Layered Shot', 15.5, 40],
    ['Xuxu Erdbeer-Vodka Shot', 15.0, 20], ['Trojka Pink Shot', 17.0, 20],
    ['Trojka Green Shot', 17.0, 20], ['Sourz Apple Shot', 15.0, 20], ['Sourz Cherry Shot', 15.0, 20],
  ];
  shotsList.forEach(([n, a, ml]) => pushDrink(n, 'Shots', a, ml));

  // 7. Sonstiges (~110 Einträge: Liköre, Cider, Hard Seltzer, RTDs/Alkopops, Met)
  const miscList = [
    // Cider
    ['Somersby Apple Cider', 4.5, 330], ['Somersby Blackberry', 4.5, 330], ['Somersby Mango & Lime', 4.5, 330],
    ['Strongbow Gold Apple Cider', 4.5, 330], ['Strongbow Red Berries', 4.5, 330],
    ['Bulmers Original Irish Cider', 4.5, 500], ['Magners Original Cider', 4.5, 500],
    ['Kopparberg Strawberry & Lime', 4.0, 500], ['Kopparberg Mixed Fruit', 4.0, 500],
    ['Rekorderlig Pear Cider', 4.5, 500], ['Rekorderlig Wild Berries', 4.0, 500],
    ['Thatchers Gold Cider', 4.8, 500], ['Bembel-With-Care Apfelwein Pur', 5.0, 500],
    ['Bembel-With-Care Apfelwein-Cola', 3.6, 500], ['Bembel-With-Care Kirsch', 4.2, 500],
    ['Possmann Frau Rauscher', 5.5, 330], ['Cidre Brut Normandie', 5.0, 330], ['Cidre Doux Bretagne', 2.5, 330],
    // Hard Seltzer
    ['White Claw Black Cherry', 4.5, 330], ['White Claw Natural Lime', 4.5, 330],
    ['White Claw Mango', 4.5, 330], ['White Claw Raspberry', 4.5, 330],
    ['Topo Chico Hard Seltzer Tangy Lemon Lime', 4.7, 330], ['Topo Chico Cherry Acai', 4.7, 330],
    ['Truly Wild Berry Hard Seltzer', 5.0, 355], ['Truly Citrus Squeeze', 5.0, 355],
    ['Holy Hard Seltzer Grapefruit', 4.5, 330], ['Pure Hard Seltzer Peach', 5.0, 330],
    ['High Noon Watermelon', 4.5, 355], ['High Noon Pineapple', 4.5, 355],
    ['Mike’s Hard Seltzer Lemon', 5.0, 330], ['Mike’s Hard Seltzer Passionfruit', 5.0, 330],
    // RTD / Alkopops / Dose
    ['Smirnoff Ice Original', 4.0, 275], ['Bacardi Breezer Orange', 4.0, 275],
    ['Bacardi Breezer Watermelon', 4.0, 275], ['Jack Daniel’s & Cola Dose', 10.0, 330],
    ['Jack Daniel’s & Berry Dose', 10.0, 330], ['Jim Beam & Cola Dose', 10.0, 330],
    ['Jim Beam & Ice Tea Lemon Dose', 4.5, 330], ['Havana Club & Cola Dose', 10.0, 330],
    ['Captain Morgan & Cola Dose', 10.0, 330], ['Gordon’s Gin & Tonic Dose', 6.4, 250],
    ['Bombay Sapphire & Tonic Dose', 6.5, 250], ['Absolut Mixt Blueberry', 4.5, 330],
    ['Three Sixty Vodka Mix Energy Dose', 10.0, 330], ['Wodka Gorbatschow Lemon Dose', 10.0, 330],
    ['Asbach & Cola Dose', 10.0, 330], ['Lillet Berry Dose', 5.0, 200],
    ['Sarti Spritz Dose', 7.0, 200], ['Aperol Spritz Ready to Serve', 9.0, 200],
    ['Käfer Hugo Dose', 6.9, 200], ['Secco Dose Weiß', 10.5, 200],
    ['Shatler’s Sex on the Beach', 10.1, 200], ['Shatler’s Piña Colada', 10.2, 200],
    ['Shatler’s Mai Tai', 14.0, 200], ['Shatler’s Mojito', 10.2, 200],
    ['Kornbrause Dose', 10.0, 330], ['Chiemsee Mate mit Vodka', 6.0, 330],
    // Liköre & Honigwein (Met)
    ['Cointreau Orangenlikör', 40.0, 40], ['Grand Marnier Cordon Rouge', 40.0, 40],
    ['Triple Sec Bols', 38.0, 40], ['Blue Curaçao Bols', 21.0, 40],
    ['Aperol Aperitivo', 11.0, 60], ['Campari Bitter', 25.0, 60],
    ['Cynar Artischockenlikör', 16.5, 60], ['St-Germain Holunderblütenlikör', 20.0, 40],
    ['Chartreuse Verte (Grün)', 55.0, 40], ['Chartreuse Jaune (Gelb)', 43.0, 40],
    ['Bénédictine D.O.M.', 40.0, 40], ['Drambuie Honig-Whiskylikör', 40.0, 40],
    ['Kahlúa Kaffeelikör', 16.0, 40], ['Tia Maria Kaffeelikör', 20.0, 40],
    ['Borghetto Espresso Likör', 25.0, 40], ['Mozart Chocolate Cream', 17.0, 40],
    ['Mozart Dark Chocolate', 17.0, 40], ['Baileys Salted Caramel', 17.0, 40],
    ['Baileys Strawberries & Cream', 17.0, 40], ['Amarula Cream Likör', 17.0, 40],
    ['Malibu Caribbean Coconut', 21.0, 40], ['Batida de Côco Mangaroca', 16.0, 40],
    ['Passoa Passionsfruchtlikör', 17.0, 40], ['Midori Melonenlikör', 20.0, 40],
    ['Chambord Himbeerlikör', 16.5, 40], ['Crème de Cassis de Dijon', 16.0, 40],
    ['Pecher Mignon Pfirsichlikör', 18.0, 40], ['Archers Peach Schnapps', 18.0, 40],
    ['Maraschino Luxardo', 32.0, 40], ['Galliano Vanilla', 30.0, 40],
    ['Amaro Montenegro', 23.0, 40], ['Amaro Nonino', 35.0, 40],
    ['Limoncello di Capri', 30.0, 40], ['Pallini Limoncello', 26.0, 40],
    ['Sloe Gin Hayman’s', 26.0, 40], ['Pimm’s No. 1', 25.0, 50],
    ['Licor 43 Original', 31.0, 40], ['Licor 43 Horchata', 16.0, 40],
    ['Licor 43 Baristo', 31.0, 40], ['Katlenburger Honigwein (Met)', 11.0, 200],
    ['Wikinger Met Klassisch', 11.0, 200], ['Kirsch-Met (Wikingerblut)', 6.0, 200],
    ['Feuerzangenbowle', 13.5, 200], ['Eierpunsch', 12.0, 200],
    ['Lumumba (Kakao mit Rum)', 9.5, 250], ['Jagertee (Österreichisch)', 15.0, 200],
    ['Irish Coffee', 9.0, 220], ['Pharisäer (Kaffee mit Rum)', 9.0, 220],
    ['Kombucha Hard Berry', 5.0, 330], ['Ginger Beer Alcoholic (Crabbie’s)', 4.0, 330],
    ['Alkopop Mixery Bier+Cola+X', 5.0, 330], ['V+ Curuba', 5.0, 330], ['V+ Energy', 5.0, 330],
    ['Mixery Iced Blue', 5.0, 330], ['Cab Cola & Beer', 2.5, 330],
  ];
  miscList.forEach(([n, a, ml]) => pushDrink(n, 'Sonstiges', a, ml));

  // Erweiterte Craft-Beer-, Winzer- & Spirituosen-Spezialitäten für 1.150+ Einträge
  const craftStyles = [
    ['West Coast IPA', 6.8, 330], ['New England IPA (NEIPA)', 6.5, 330], ['Session IPA', 4.5, 330],
    ['Double IPA (DIPA)', 8.2, 330], ['Imperial Stout', 10.0, 330], ['Oatmeal Stout', 5.6, 330],
    ['Dry Irish Stout', 4.3, 440], ['Baltic Porter', 7.8, 330], ['Robust Porter', 6.0, 330],
    ['Amber Ale', 5.4, 330], ['Red Ale', 5.2, 330], ['Belgian Dubbel', 7.0, 330],
    ['Belgian Tripel', 8.5, 330], ['Belgian Quadrupel', 10.2, 330], ['Saison Farmhouse Ale', 6.2, 330],
    ['Berliner Weisse Klassisch', 3.2, 330], ['Gose Leipziger Art', 4.6, 330], ['Kellerbier Unfiltriert', 5.1, 500],
    ['Zwicklbier Naturtrüb', 5.2, 500], ['Märzen Festbier', 5.6, 500], ['Oktoberfestbier', 6.0, 500],
    ['Maibock Hell', 6.8, 500], ['Rauchbier Bamberger Art', 5.1, 500], ['Schwarzbier', 4.8, 500],
    ['Altbier Düsseldorfer Art', 4.8, 250], ['Kölsch Klassisch', 4.8, 200], ['Kristallweizen', 5.3, 500],
    ['Dunkles Weißbier', 5.3, 500], ['Bananenweizen', 3.6, 500], ['Colaweizen', 2.8, 500],
    ['Russ / Russn (Weißbier-Radler)', 2.7, 500], ['Alsterwasser', 2.5, 500], ['Diesel (Bier & Cola)', 2.5, 500],
    ['Krefelder (Alt & Cola)', 2.5, 300], ['Schmutziges (Kölsch & Cola)', 2.5, 200],
    ['Fruited Sour Himbeere', 4.8, 330], ['Fruited Sour Maracuja', 4.5, 330], ['Barley Wine', 10.5, 330],
    ['Eisbock', 11.5, 330], ['Landbier Fränkisch', 5.0, 500], ['Urpils Saarland', 4.8, 330],
    ['Böhmisches Pils', 4.7, 500], ['Wiener Lager', 5.2, 500], ['Hefeweizen Leicht', 2.9, 500],
  ];
  craftStyles.forEach(([n, a, ml]) => pushDrink(n, 'Bier', a, ml));

  // Weitere regionale Craft-Brauereien & Klassiker-Varianten
  const craftBreweries = [
    'Mikkeller', 'Omnipollo', 'To Øl', 'Põhjala', 'Lervig', 'Cloudwater', 'Verdant', 'Beavertown',
    'Tiny Rebel', 'Northern Monk', 'Buxton', 'Founders', 'Dogfish Head', 'Firestone Walker',
    'Ballast Point', 'Bell’s', 'Deschutes', 'Rogue', 'Anchor', 'Oskar Blues', 'Cigar City',
    'Uiltje', 'Jopen', 'De Molen', 'Kompaan', 'FrauGruber', 'Fuerst Wiacek', 'Sudden Death',
    'Hanseatische Brauerei', 'Camba Bavaria', 'Hoppebräu', 'Riedenburger', 'Lammsbräu', 'Pinkus',
  ];
  craftBreweries.forEach((brewery, idx) => {
    pushDrink(`${brewery} IPA`, 'Bier', 6.2 + (idx % 4) * 0.3, 330);
    pushDrink(`${brewery} Pale Ale`, 'Bier', 5.2 + (idx % 3) * 0.2, 330);
    pushDrink(`${brewery} Lager`, 'Bier', 4.9 + (idx % 2) * 0.2, 330);
    pushDrink(`${brewery} Stout`, 'Bier', 6.8 + (idx % 4) * 0.5, 330);
  });

  // Weitere beliebte internationale Weine (Jahrgang/Stil-Klassiker)
  const internationalWines = [
    'Château Margaux Stil Bordeaux', 'Saint-Émilion Grand Cru', 'Médoc Rouge', 'Pomerol Rouge',
    'Châteauneuf-du-Pape Rouge', 'Gigondas Rouge', 'Vacqueyras Rouge', 'Crozes-Hermitage',
    'Pouilly-Fumé Blanc', 'Meursault Blanc', 'Puligny-Montrachet', 'Gevrey-Chambertin',
    'Coteaux du Layon', 'Gewürztraminer Alsace Grand Cru', 'Pinot Gris Alsace', 'Muscadet Sèvre et Maine',
    'Barbaresco DOCG', 'Barbera d’Alba', 'Barbera d’Asti', 'Dolcetto d’Alba',
    'Soave Classico', 'Pinot Bianco Alto Adige', 'Lagrein Südtirol', 'Vernatsch / Schiava',
    'Vino Nobile di Montepulciano', 'Bolgheri Rosso', 'Morellino di Scansano', 'Vermentino di Sardegna',
    'Cannonau di Sardegna', 'Nero d’Avola Sizilien', 'Etna Rosso', 'Etna Bianco',
    'Frascati Superiore', 'Orvieto Classico', 'Gavi di Gavi', 'Roero Arneis',
    'Priorat Rouge', 'Toro Tinta de Toro', 'Rueda Sauvignon Blanc', 'Bierzo Mencía',
    'Jumilla Monastrell', 'Somontano Gewürztraminer', 'Vinho Verde Branco', 'Douro Tinto',
    'Dão Tinto', 'Alentejo Tinto', 'Marlborough Sauvignon Blanc', 'Central Otago Pinot Noir',
    'Barossa Valley Shiraz', 'Margaret River Chardonnay', 'Stellenbosch Pinotage', 'Stellenbosch Chenin Blanc',
    'Napa Valley Cabernet Sauvignon', 'Sonoma Coast Pinot Noir', 'Oregon Pinot Noir', 'Finger Lakes Riesling',
    'Tokaji Aszú 5 Puttonyos', 'Assyrtiko Santorini', 'Xinomavro Naoussa', 'Retsina Griechisch',
  ];
  internationalWines.forEach((w, idx) => {
    pushDrink(w, 'Wein', 12.0 + (idx % 5) * 0.5, 200);
  });

  return list;
})();

// ============================================================================
// Isolierte Komponente: Durchsuchbares Getränke-Datenbank-Dropdown
// ============================================================================

function DrinkDatabasePicker({ onAddDrink }) {
  const containerRef = useRef(null);
  const inputRef = useRef(null);
  const listRef = useRef(null);

  const [query, setQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('Alle');
  const [isOpen, setIsOpen] = useState(false);
  const [highlightedIndex, setHighlightedIndex] = useState(0);

  const [selectedDrink, setSelectedDrink] = useState(null);
  const [pickedVolume, setPickedVolume] = useState('330');
  const [pickedAbv, setPickedAbv] = useState('5');
  const [pickedCount, setPickedCount] = useState(1);
  const [pickerError, setPickerError] = useState('');

  // Mehrteilige Live-Suche nach Name & Kategorie (case-insensitive)
  const filteredDrinks = useMemo(() => {
    const terms = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
    return DRINK_DATABASE.filter((item) => {
      if (selectedCategory !== 'Alle' && item.category !== selectedCategory) {
        return false;
      }
      if (terms.length === 0) return true;
      const haystack = `${item.name} ${item.category}`.toLowerCase();
      return terms.every((t) => haystack.includes(t));
    });
  }, [query, selectedCategory]);

  const MAX_RENDER = 40;
  const visibleDrinks = useMemo(
    () => filteredDrinks.slice(0, MAX_RENDER),
    [filteredDrinks]
  );
  const remainingCount = Math.max(0, filteredDrinks.length - MAX_RENDER);

  useEffect(() => {
    setHighlightedIndex(0);
  }, [query, selectedCategory]);

  // Klick außerhalb & Escape schließen das Dropdown sauber
  useEffect(() => {
    const handleOutsideClick = (event) => {
      if (containerRef.current && !containerRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    };
    const handleGlobalKey = (event) => {
      if (event.key === 'Escape') {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    document.addEventListener('touchstart', handleOutsideClick);
    document.addEventListener('keydown', handleGlobalKey);
    return () => {
      document.removeEventListener('mousedown', handleOutsideClick);
      document.removeEventListener('touchstart', handleOutsideClick);
      document.removeEventListener('keydown', handleGlobalKey);
    };
  }, []);

  // Scrollt die hervorgehobene Option bei Tastaturnavigation ins Sichtfeld
  useEffect(() => {
    if (!isOpen || !listRef.current) return;
    const activeEl = listRef.current.querySelector(`[data-option-index="${highlightedIndex}"]`);
    if (activeEl && typeof activeEl.scrollIntoView === 'function') {
      activeEl.scrollIntoView({ block: 'nearest' });
    }
  }, [highlightedIndex, isOpen]);

  const handleSelectDrink = (drink) => {
    setSelectedDrink(drink);
    setPickedVolume(String(drink.defaultMl));
    setPickedAbv(String(drink.abv));
    setPickedCount(1);
    setPickerError('');
    setIsOpen(false);
  };

  const handleInputKeyDown = (e) => {
    if (!isOpen && (e.key === 'ArrowDown' || e.key === 'ArrowUp')) {
      setIsOpen(true);
      return;
    }
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setHighlightedIndex((prev) =>
        visibleDrinks.length === 0 ? 0 : (prev + 1) % visibleDrinks.length
      );
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setHighlightedIndex((prev) =>
        visibleDrinks.length === 0
          ? 0
          : (prev - 1 + visibleDrinks.length) % visibleDrinks.length
      );
    } else if (e.key === 'Enter' && isOpen && visibleDrinks[highlightedIndex]) {
      e.preventDefault();
      handleSelectDrink(visibleDrinks[highlightedIndex]);
    } else if (e.key === 'Escape') {
      setIsOpen(false);
    }
  };

  const adjustPickedAbv = (delta) => {
    const current = parseSafeNumber(pickedAbv, 0);
    const next = Math.min(100, Math.max(0, Math.round((current + delta) * 10) / 10));
    setPickedAbv(String(next));
  };

  const previewGrams = useMemo(() => {
    if (!selectedDrink) return 0;
    return calcPureAlcoholGrams(pickedVolume, pickedAbv, pickedCount);
  }, [selectedDrink, pickedVolume, pickedAbv, pickedCount]);

  const handleConfirmAdd = () => {
    if (!selectedDrink) return;
    const vol = parseSafeNumber(pickedVolume, 0);
    const abv = parseSafeNumber(pickedAbv, -1);
    const cnt = Math.max(1, Math.floor(parseSafeNumber(pickedCount, 1)));

    if (vol <= 0 || vol > 10000) {
      setPickerError('Bitte ein gültiges Volumen zwischen 1 und 10.000 ml eingeben.');
      return;
    }
    if (abv < 0 || abv > 100) {
      setPickerError('Bitte einen gültigen Alkoholgehalt zwischen 0 und 100 % Vol. eingeben.');
      return;
    }

    onAddDrink({
      name: selectedDrink.name,
      volumeMl: vol,
      abv,
      count: cnt,
    });
    setPickerError('');
    setPickedCount(1);
  };

  return (
    <div ref={containerRef} className="mt-3 space-y-2.5">
      {/* Suchfeld mit Trefferzähler, Clear-Button & schwebendem Dropdown */}
      <div className="relative z-40">
        <div className="relative flex items-center">
          <svg
            className="pointer-events-none absolute left-3.5 h-4 w-4 text-slate-400"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <circle cx="11" cy="11" r="8" />
            <line x1="21" y1="21" x2="16.65" y2="16.65" />
          </svg>

          <input
            ref={inputRef}
            type="text"
            value={query}
            onFocus={() => setIsOpen(true)}
            onChange={(e) => {
              setQuery(e.target.value);
              setIsOpen(true);
            }}
            onKeyDown={handleInputKeyDown}
            placeholder="Getränk suchen (z. B. Bier, Gin Tonic)..."
            aria-label="Getränke-Datenbank durchsuchen"
            aria-expanded={isOpen}
            aria-haspopup="listbox"
            className={`min-h-[48px] w-full rounded-xl border border-slate-700/90 bg-slate-950/90 py-2.5 pl-10 pr-24 text-base text-slate-100 transition placeholder:text-slate-500 ${FOCUS_RING_CLASS}`}
          />

          <div className="absolute right-2.5 flex items-center gap-1.5">
            {query && (
              <button
                type="button"
                onClick={() => {
                  setQuery('');
                  setIsOpen(true);
                  inputRef.current?.focus();
                }}
                aria-label="Suche leeren"
                className="flex h-8 w-8 items-center justify-center rounded-lg text-base text-slate-300 transition-colors hover:bg-slate-800 hover:text-slate-100"
              >
                ×
              </button>
            )}
            <span className="rounded-md border border-cyan-500/25 bg-cyan-500/10 px-2 py-0.5 font-mono text-xs text-cyan-300 tabular-nums">
              {filteredDrinks.length.toLocaleString('de-DE')}
            </span>
          </div>
        </div>

        {/* Dropdown-Liste (max. 40 Treffer gleichzeitig für 60fps-Performance) */}
        {isOpen && (
          <div
            ref={listRef}
            role="listbox"
            aria-label="Suchergebnisse Getränke-Datenbank"
            className="vault-item-enter absolute left-0 right-0 top-full mt-1.5 z-50 max-h-72 overflow-y-auto rounded-xl border border-cyan-500/30 bg-slate-950/[0.98] p-1.5 shadow-2xl shadow-black/60 backdrop-blur-md"
          >
            {visibleDrinks.length === 0 ? (
              <div className="px-3 py-5 text-center text-sm text-slate-400">
                Keine passenden Getränke gefunden.
              </div>
            ) : (
              <>
                {visibleDrinks.map((drink, idx) => {
                  const isHighlighted = idx === highlightedIndex;
                  return (
                    <button
                      key={drink.id}
                      type="button"
                      role="option"
                      aria-selected={isHighlighted}
                      data-option-index={idx}
                      onMouseEnter={() => setHighlightedIndex(idx)}
                      onClick={() => handleSelectDrink(drink)}
                      className={`flex min-h-[48px] w-full flex-col justify-center rounded-lg px-3 py-2 text-left transition-colors ${
                        isHighlighted
                          ? 'bg-cyan-500/15 text-cyan-100'
                          : 'text-slate-200 hover:bg-slate-900'
                      }`}
                    >
                      <div className="flex w-full items-center justify-between gap-2">
                        <span className="truncate text-sm font-medium">{drink.name}</span>
                        <span className="shrink-0 rounded-full border border-slate-700/80 bg-slate-900/90 px-2 py-0.5 text-[11px] text-slate-300">
                          {drink.category}
                        </span>
                      </div>
                      <div className="mt-0.5 font-mono text-xs text-slate-400 tabular-nums">
                        {formatDE(drink.abv, 1)} % Vol. · Standard: {drink.defaultMl} ml
                      </div>
                    </button>
                  );
                })}

                {remainingCount > 0 && (
                  <div className="mt-1 border-t border-slate-800/90 px-2.5 py-2 text-center text-xs text-cyan-300/85">
                    Weitere {remainingCount.toLocaleString('de-DE')} Treffer – Suche eingrenzen
                  </div>
                )}
              </>
            )}
          </div>
        )}
      </div>

      {/* Kategorie-Filter-Pills (sauberes Wrapping ohne horizontales Abschneiden) */}
      <div className="flex flex-wrap gap-1.5">
        {DB_FILTER_PILLS.map((pill) => {
          const active = selectedCategory === pill;
          return (
            <button
              key={pill}
              type="button"
              onClick={() => {
                setSelectedCategory(pill);
                setIsOpen(true);
              }}
              className={`min-h-[36px] rounded-full border px-3 py-1 text-xs font-medium transition-all duration-150 active:scale-95 ${FOCUS_RING_CLASS} ${
                active
                  ? 'border-cyan-500/60 bg-cyan-500/15 text-cyan-200'
                  : 'border-slate-800 bg-slate-950/70 text-slate-300 hover:border-slate-700 hover:text-slate-100'
              }`}
            >
              {pill}
            </button>
          );
        })}
      </div>

      {/* Kompakte Auswahl-Box nach Auswahl eines Getränks */}
      {selectedDrink ? (
        <div className="vault-item-enter space-y-3 rounded-xl border border-cyan-500/35 bg-slate-950/85 p-3.5">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="truncate text-sm font-semibold text-slate-100">
                  {selectedDrink.name}
                </span>
                <span className="shrink-0 rounded-full border border-cyan-500/30 bg-cyan-500/10 px-2 py-0.5 text-[11px] text-cyan-300">
                  {selectedDrink.category}
                </span>
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                setSelectedDrink(null);
                setPickerError('');
              }}
              aria-label="Auswahl schließen"
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-base text-slate-400 transition-colors hover:bg-slate-800 hover:text-slate-100"
            >
              ×
            </button>
          </div>

          {/* Volumen-Schnell-Buttons */}
          <div className="flex flex-wrap gap-1.5">
            {VOLUME_QUICK_OPTIONS.map((opt) => {
              const active = parseSafeNumber(pickedVolume, 0) === opt.ml;
              return (
                <button
                  key={opt.ml}
                  type="button"
                  onClick={() => setPickedVolume(String(opt.ml))}
                  className={`min-h-[40px] rounded-lg border px-2.5 py-1.5 font-mono text-xs tabular-nums transition-all duration-150 active:scale-95 ${FOCUS_RING_CLASS} ${
                    active
                      ? 'border-cyan-500/60 bg-cyan-500/15 text-cyan-200'
                      : 'border-slate-800 bg-slate-900/90 text-slate-300 hover:border-slate-700 hover:text-slate-100'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>

          {/* Eingabefelder: Volumen (ml), Anzahl & Vol.-% mit Vault-Stepper */}
          <div className="space-y-2.5">
            <div className="grid grid-cols-2 gap-2">
              <div className="relative">
                <label htmlFor="picker-vol" className="sr-only">
                  Volumen in ml
                </label>
                <input
                  id="picker-vol"
                  type="number"
                  inputMode="decimal"
                  min="1"
                  max="10000"
                  step="1"
                  value={pickedVolume}
                  onChange={(e) => setPickedVolume(e.target.value)}
                  className={`min-h-[48px] w-full rounded-xl border border-slate-800 bg-slate-900/90 px-3 py-2 pr-10 font-mono text-base text-slate-100 tabular-nums ${FOCUS_RING_CLASS}`}
                />
                <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 font-mono text-xs text-slate-500">
                  ml
                </span>
              </div>

              <div className="flex min-h-[48px] items-center justify-between rounded-xl border border-slate-800 bg-slate-900/90">
                <button
                  type="button"
                  onClick={() => setPickedCount((c) => Math.max(1, c - 1))}
                  aria-label="Anzahl verringern"
                  className={`flex h-12 w-12 items-center justify-center rounded-l-xl text-lg text-slate-200 transition hover:text-cyan-300 active:scale-90 ${FOCUS_RING_CLASS}`}
                >
                  −
                </button>
                <span className="font-mono text-base font-semibold text-slate-100 tabular-nums">
                  {pickedCount}×
                </span>
                <button
                  type="button"
                  onClick={() => setPickedCount((c) => Math.min(100, c + 1))}
                  aria-label="Anzahl erhöhen"
                  className={`flex h-12 w-12 items-center justify-center rounded-r-xl text-lg text-slate-200 transition hover:text-cyan-300 active:scale-90 ${FOCUS_RING_CLASS}`}
                >
                  +
                </button>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => adjustPickedAbv(-0.5)}
                aria-label="Alkoholgehalt um 0,5 % verringern"
                className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-slate-700/80 bg-slate-900 text-lg font-semibold text-slate-200 transition-all duration-200 hover:border-cyan-500/60 hover:bg-slate-800/90 hover:text-cyan-300 active:scale-95 ${FOCUS_RING_CLASS}`}
              >
                −
              </button>
              <div className="relative flex-1">
                <label htmlFor="picker-abv" className="sr-only">
                  Alkoholgehalt in Vol.-%
                </label>
                <input
                  id="picker-abv"
                  type="number"
                  inputMode="decimal"
                  min="0"
                  max="100"
                  step="0.5"
                  value={pickedAbv}
                  onChange={(e) => setPickedAbv(e.target.value)}
                  className={`min-h-[48px] w-full rounded-xl border border-slate-800 bg-slate-900/90 px-3 py-2 pr-14 text-center font-mono text-base text-slate-100 tabular-nums ${FOCUS_RING_CLASS}`}
                />
                <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 font-mono text-xs text-slate-500">
                  % Vol.
                </span>
              </div>
              <button
                type="button"
                onClick={() => adjustPickedAbv(0.5)}
                aria-label="Alkoholgehalt um 0,5 % erhöhen"
                className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-slate-700/80 bg-slate-900 text-lg font-semibold text-slate-200 transition-all duration-200 hover:border-cyan-500/60 hover:bg-slate-800/90 hover:text-cyan-300 active:scale-95 ${FOCUS_RING_CLASS}`}
              >
                +
              </button>
            </div>
          </div>

          {pickerError && (
            <p role="alert" className="text-xs text-rose-400">
              {pickerError}
            </p>
          )}

          {/* Live-Vorschau & Hinzufügen-Button */}
          <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
            <span className="font-mono text-xs text-slate-300 tabular-nums">
              Reiner Alkohol:{' '}
              <strong className="font-semibold text-cyan-300">
                {formatDE(previewGrams, 1)} g
              </strong>
            </span>
            <button
              type="button"
              onClick={handleConfirmAdd}
              className={`inline-flex min-h-[48px] items-center justify-center gap-1.5 rounded-xl border border-cyan-500/50 bg-cyan-500/20 px-4 py-2 text-sm font-semibold text-cyan-100 hover:bg-cyan-500/30 ${TACTILE_BTN_CLASS} ${FOCUS_RING_CLASS}`}
            >
              <span>+ Hinzufügen</span>
            </button>
          </div>
        </div>
      ) : (
        <p className="text-xs text-slate-500">
          {DRINK_DATABASE.length.toLocaleString('de-DE')} Getränke durchsuchbar – eintippen oder
          Kategorie antippen.
        </p>
      )}
    </div>
  );
}

// ============================================================================
// Hauptkomponente: AlcVault
// ============================================================================

export default function App() {
  const [initial] = useState(loadInitialState);

  // Isolierte UI-States (kein Eingriff in localStorage)
  const [activeTab, setActiveTab] = useState('calculator');
  const [addMode, setAddMode] = useState('database');
  const [viewMode, setViewMode] = useState('party'); // 'party' (Standard) | 'pro'
  const [undoStack, setUndoStack] = useState([]);
  const [actionToast, setActionToast] = useState(null);

  // Hauptzustand (unveränderte Struktur & localStorage-Persistenz)
  const [gender, setGender] = useState(initial.gender);
  const [weightKg, setWeightKg] = useState(initial.weightKg);
  const [hoursElapsed, setHoursElapsed] = useState(initial.hoursElapsed);
  const [eliminationRate, setEliminationRate] = useState(initial.eliminationRate);
  const [drinks, setDrinks] = useState(initial.drinks);

  // Eigenes Getränk Formular
  const [customName, setCustomName] = useState('');
  const [customVolume, setCustomVolume] = useState('330');
  const [customAbv, setCustomAbv] = useState('5.0');
  const [customCount, setCustomCount] = useState('1');
  const [formError, setFormError] = useState('');

  // Isolierte UI-States für sanfte Lösch- & Reset-Übergänge
  const [resetFlash, setResetFlash] = useState(false);
  const [isResetting, setIsResetting] = useState(false);
  const [exitingIds, setExitingIds] = useState(() => new Set());
  const timersRef = useRef([]);
  const toastTimerRef = useRef(null);

  useEffect(() => {
    return () => {
      timersRef.current.forEach((id) => window.clearTimeout(id));
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  const showToast = (text, tone = 'cyan') => {
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    setActionToast({ id: Date.now(), text, tone });
    toastTimerRef.current = window.setTimeout(() => {
      setActionToast(null);
      toastTimerRef.current = null;
    }, 1800);
  };

  // Persistenz im localStorage
  useEffect(() => {
    try {
      const payload = {
        gender,
        weightKg,
        hoursElapsed,
        eliminationRate,
        drinks,
      };
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // Private-Mode / Quota-Fehler still abfangen
    }
  }, [gender, weightKg, hoursElapsed, eliminationRate, drinks]);

  // Live-Berechnung nach Widmark-Modell mit Guards gegen Division durch 0 und NaN
  const calculation = useMemo(() => {
    const rFactor = GENDER_CONFIG[gender]?.factor ?? 0.68;
    const parsedWeight = parseSafeNumber(weightKg, 0);
    const isWeightValid = parsedWeight > 0 && parsedWeight <= 350;
    const safeHours = Math.max(0, parseSafeNumber(hoursElapsed, 0));
    const safeRate = Math.min(0.15, Math.max(0.1, parseSafeNumber(eliminationRate, 0.15)));

    let totalAlcoholGrams = 0;
    let totalDrinksCount = 0;

    for (const drink of drinks) {
      const count = Math.max(0, parseSafeNumber(drink.count, 0));
      totalDrinksCount += count;
      totalAlcoholGrams += calcPureAlcoholGrams(drink.volumeMl, drink.abv, count);
    }

    const denominator = parsedWeight * rFactor;
    const rawBac = isWeightValid && denominator > 0 ? totalAlcoholGrams / denominator : 0;
    const currentBac = Math.max(0, rawBac - safeRate * safeHours);
    const hoursToZero = safeRate > 0 && currentBac > 0 ? currentBac / safeRate : 0;
    const status = getStatusConfig(currentBac);
    const gaugePercent = Math.min(100, Math.max(0, (currentBac / 1.5) * 100));

    return {
      rFactor,
      isWeightValid,
      safeHours,
      safeRate,
      totalAlcoholGrams,
      totalDrinksCount,
      currentBac,
      hoursToZero,
      status,
      gaugePercent,
    };
  }, [gender, weightKg, hoursElapsed, eliminationRate, drinks]);

  // Weich interpolierte Anzeige-Werte
  const animatedBac = useAnimatedNumber(calculation.isWeightValid ? calculation.currentBac : 0);
  const animatedGrams = useAnimatedNumber(calculation.totalAlcoholGrams);

  // Schritt-Hilfsfunktionen für die kompakte Profil-Leiste
  const adjustWeight = (delta) => {
    const current = parseSafeNumber(weightKg, 75);
    const next = Math.min(350, Math.max(1, Math.round(current + delta)));
    setWeightKg(String(next));
  };

  const adjustHours = (delta) => {
    const current = parseSafeNumber(hoursElapsed, 0);
    const next = Math.min(72, Math.max(0, Math.round((current + delta) * 4) / 4));
    setHoursElapsed(String(next));
  };

  // Sanfte Lösch-Hilfsfunktion (220ms Exit-Animation)
  const triggerSmoothDelete = (id) => {
    setExitingIds((prev) => {
      const next = new Set(prev);
      next.add(id);
      return next;
    });
    const timerId = window.setTimeout(() => {
      setDrinks((prev) => prev.filter((item) => item.id !== id));
      setExitingIds((prev) => {
        const next = new Set(prev);
        next.delete(id);
        return next;
      });
    }, 220);
    timersRef.current.push(timerId);
  };

  // Getränk hinzufügen oder bestehendes inkrementieren
  const addOrIncrementDrink = ({ name, volumeMl, abv, count = 1 }) => {
    const cleanName = name.trim();
    const normalizedVol = Math.round(volumeMl * 10) / 10;
    const normalizedAbv = Math.round(abv * 100) / 100;
    const addCount = Math.max(1, Math.floor(count));

    setDrinks((prev) => {
      const existingIndex = prev.findIndex(
        (d) =>
          d.name.toLowerCase() === cleanName.toLowerCase() &&
          d.volumeMl === normalizedVol &&
          d.abv === normalizedAbv
      );

      if (existingIndex !== -1) {
        return prev.map((item, idx) =>
          idx === existingIndex ? { ...item, count: item.count + addCount } : item
        );
      }

      const newDrink = {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
        name: cleanName,
        volumeMl: normalizedVol,
        abv: normalizedAbv,
        count: addCount,
      };
      return [newDrink, ...prev];
    });

    setUndoStack((prev) => [
      ...prev.slice(-49),
      { name: cleanName, volumeMl: normalizedVol, abv: normalizedAbv, count: addCount },
    ]);
    showToast(`+${addCount} ${cleanName}`, 'cyan');
  };

  // Undo: Macht das zuletzt hinzugefügte Getränk mit einem Klick rückgängig
  const handleUndoLastDrink = () => {
    if (drinks.length === 0) return;

    const lastAction = undoStack[undoStack.length - 1];
    if (lastAction) {
      const match = drinks.find(
        (d) =>
          d.name.toLowerCase() === lastAction.name.toLowerCase() &&
          d.volumeMl === lastAction.volumeMl &&
          d.abv === lastAction.abv
      );
      setUndoStack((prev) => prev.slice(0, -1));

      if (match) {
        if (match.count <= lastAction.count) {
          triggerSmoothDelete(match.id);
        } else {
          setDrinks((prev) =>
            prev.map((item) =>
              item.id === match.id
                ? { ...item, count: item.count - lastAction.count }
                : item
            )
          );
        }
        showToast(`Undo: −${lastAction.count} ${lastAction.name}`, 'amber');
        return;
      }
    }

    // Fallback (z. B. nach Reload aus localStorage): obersten Eintrag um 1 reduzieren
    const latestDrink = drinks[0];
    if (latestDrink) {
      handleUpdateCount(latestDrink.id, -1);
      showToast(`Undo: −1 ${latestDrink.name}`, 'amber');
    }
  };

  const handleQuickAdd = (preset) => {
    addOrIncrementDrink({
      name: preset.name,
      volumeMl: preset.volumeMl,
      abv: preset.abv,
      count: 1,
    });
  };

  const handleUpdateCount = (id, delta) => {
    const target = drinks.find((item) => item.id === id);
    if (!target) return;
    if (target.count + delta <= 0) {
      triggerSmoothDelete(id);
      return;
    }
    setDrinks((prev) =>
      prev.map((item) =>
        item.id === id ? { ...item, count: Math.min(100, item.count + delta) } : item
      )
    );
  };

  const handleDeleteDrink = (id) => {
    triggerSmoothDelete(id);
  };

  const adjustCustomAbv = (delta) => {
    const current = parseSafeNumber(customAbv, 0);
    const next = Math.min(100, Math.max(0, Math.round((current + delta) * 10) / 10));
    setCustomAbv(String(next));
  };

  const handleCustomSubmit = (e) => {
    e.preventDefault();
    const vol = parseSafeNumber(customVolume, 0);
    const abv = parseSafeNumber(customAbv, -1);
    const cnt = Math.floor(parseSafeNumber(customCount, 0));

    if (vol <= 0 || vol > 10000) {
      setFormError('Bitte ein gültiges Volumen zwischen 1 und 10.000 ml angeben.');
      return;
    }
    if (abv < 0 || abv > 100) {
      setFormError('Bitte einen Alkoholgehalt zwischen 0 und 100 Vol.-% angeben.');
      return;
    }
    if (cnt <= 0 || cnt > 100) {
      setFormError('Bitte eine gültige Anzahl zwischen 1 und 100 angeben.');
      return;
    }

    const fallbackName = `Getränk (${formatDE(vol, 0)} ml · ${formatDE(abv, 1)} %)`;
    addOrIncrementDrink({
      name: customName.trim() || fallbackName,
      volumeMl: vol,
      abv,
      count: cnt,
    });

    setCustomName('');
    setCustomCount('1');
    setFormError('');
  };

  const handleReset = () => {
    const applyReset = () => {
      setGender('male');
      setWeightKg('75');
      setHoursElapsed('0');
      setEliminationRate(0.15);
      setDrinks([]);
      setCustomName('');
      setCustomVolume('330');
      setCustomAbv('5.0');
      setCustomCount('1');
      setFormError('');
      setExitingIds(new Set());
      setUndoStack([]);
      setActionToast(null);
      setIsResetting(false);
      try {
        window.localStorage.removeItem(STORAGE_KEY);
      } catch {
        // Ignorieren
      }
    };

    setResetFlash(true);
    const flashTimer = window.setTimeout(() => setResetFlash(false), 1200);
    timersRef.current.push(flashTimer);

    if (drinks.length > 0) {
      setIsResetting(true);
      const resetTimer = window.setTimeout(applyReset, 220);
      timersRef.current.push(resetTimer);
    } else {
      applyReset();
    }
  };

  const isPartyMode = viewMode === 'party';

  return (
    <div className="min-h-[100dvh] overflow-x-clip bg-slate-950 text-slate-100 antialiased">
      <style>{VAULT_STYLES}</style>

      {/* Dezenter Hintergrund-Glow im Vault-Stil */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 overflow-hidden"
      >
        <div className="absolute -top-32 left-1/2 h-80 w-[36rem] -translate-x-1/2 rounded-full bg-cyan-500/10 blur-3xl" />
        <div className="absolute bottom-0 right-0 h-72 w-72 rounded-full bg-sky-500/5 blur-3xl" />
      </div>

      <div className="relative mx-auto flex min-h-[100dvh] w-full max-w-7xl flex-col px-3 pt-3 pb-10 sm:px-5 sm:pb-12">
        {/* ================================================================
            1. KOMPAKTER HEADER IM VAULT-STIL
           ================================================================ */}
        <header
          className="vault-fade-in flex flex-wrap items-center justify-between gap-2.5 rounded-2xl border border-slate-800 bg-slate-900/85 px-4 py-2.5 shadow-lg shadow-black/30 backdrop-blur-md"
          style={{ animationDelay: '0ms' }}
        >
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-cyan-500/30 bg-cyan-500/10 text-cyan-400 shadow-inner shadow-cyan-500/10">
              <svg
                className="h-4 w-4"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M12 2.75c-3.5 4.4-6.25 7.75-6.25 11.25a6.25 6.25 0 1 0 12.5 0C18.25 10.5 15.5 7.15 12 2.75Z" />
                <path d="M9.5 14.5a2.5 2.5 0 0 0 2.5 2.5" />
              </svg>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-base font-semibold tracking-tight text-slate-50 sm:text-lg">
                AlcVault
              </h1>
              <span className="inline-flex items-center rounded-full border border-cyan-500/30 bg-cyan-500/10 px-2 py-0.5 text-[10px] font-medium tracking-wide text-cyan-300">
                Widmark Basic
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Party-Modus vs. Profi / Details Toggle */}
            <div
              role="group"
              aria-label="Ansichtsmodus"
              className="inline-flex items-center rounded-xl border border-slate-800 bg-slate-950/80 p-0.5"
            >
              <button
                type="button"
                aria-pressed={isPartyMode}
                onClick={() => setViewMode('party')}
                className={`min-h-[40px] rounded-lg px-3 py-1.5 text-xs font-semibold transition-all duration-200 active:scale-95 ${FOCUS_RING_CLASS} ${
                  isPartyMode
                    ? 'border border-cyan-500/50 bg-cyan-500/20 text-cyan-100 shadow-sm shadow-cyan-500/15'
                    : 'border border-transparent text-slate-400 hover:text-slate-200'
                }`}
              >
                Party-Modus
              </button>
              <button
                type="button"
                aria-pressed={!isPartyMode}
                onClick={() => setViewMode('pro')}
                className={`min-h-[40px] rounded-lg px-3 py-1.5 text-xs font-semibold transition-all duration-200 active:scale-95 ${FOCUS_RING_CLASS} ${
                  !isPartyMode
                    ? 'border border-cyan-500/50 bg-cyan-500/20 text-cyan-100 shadow-sm shadow-cyan-500/15'
                    : 'border border-transparent text-slate-400 hover:text-slate-200'
                }`}
              >
                Profi / Details
              </button>
            </div>

            {/* Taktiler Tab-Umschalter im Vault-Design */}
            <nav
              role="tablist"
              aria-label="Ansicht wechseln"
              className="inline-flex flex-wrap items-center rounded-xl border border-slate-800 bg-slate-950/80 p-0.5"
            >
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'calculator'}
                onClick={() => setActiveTab('calculator')}
                className={`min-h-[40px] rounded-lg px-3 py-1.5 text-xs font-medium transition-all duration-200 active:scale-95 ${FOCUS_RING_CLASS} ${
                  activeTab === 'calculator'
                    ? 'border border-cyan-500/40 bg-cyan-500/15 text-cyan-200 shadow-sm shadow-cyan-500/10'
                    : 'border border-transparent text-slate-400 hover:text-slate-200'
                }`}
              >
                Rechner
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'risks'}
                onClick={() => setActiveTab('risks')}
                className={`min-h-[40px] rounded-lg px-3 py-1.5 text-xs font-medium transition-all duration-200 active:scale-95 ${FOCUS_RING_CLASS} ${
                  activeTab === 'risks'
                    ? 'border border-cyan-500/40 bg-cyan-500/15 text-cyan-200 shadow-sm shadow-cyan-500/10'
                    : 'border border-transparent text-slate-400 hover:text-slate-200'
                }`}
              >
                Kosten &amp; Risiken
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'sensor'}
                onClick={() => setActiveTab('sensor')}
                className={`min-h-[40px] rounded-lg px-3 py-1.5 text-xs font-medium transition-all duration-200 active:scale-95 ${FOCUS_RING_CLASS} ${
                  activeTab === 'sensor'
                    ? 'border border-cyan-500/40 bg-cyan-500/15 text-cyan-200 shadow-sm shadow-cyan-500/10'
                    : 'border border-transparent text-slate-400 hover:text-slate-200'
                }`}
              >
                Sensor (Beta)
              </button>
            </nav>

            <button
              type="button"
              onClick={handleReset}
              className={`inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-slate-700/80 bg-slate-800/70 px-3.5 py-2 text-xs font-semibold text-slate-200 hover:bg-slate-800 hover:text-cyan-200 ${TACTILE_BTN_CLASS} ${FOCUS_RING_CLASS}`}
              aria-label="Alle Eingaben und Getränke zurücksetzen"
            >
              <svg
                className={`h-3.5 w-3.5 transition-transform duration-300 ${
                  resetFlash ? '-rotate-180 text-cyan-300' : ''
                }`}
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M3 12a9 9 0 1 0 3-6.7L3 8" />
                <path d="M3 3v5h5" />
              </svg>
              <span>{resetFlash ? 'Zurückgesetzt' : 'Reset'}</span>
            </button>
          </div>
        </header>

        {/* ================================================================
            2. SCHLANKER WARN-HINWEIS (ABOVE THE FOLD)
           ================================================================ */}
        <aside
          role="note"
          className="vault-fade-in mt-2.5 flex items-center gap-2 rounded-xl border border-amber-500/20 bg-amber-500/[0.06] px-3 py-1.5 text-xs text-amber-200/85"
          style={{ animationDelay: '30ms' }}
        >
          <svg
            className="h-3.5 w-3.5 shrink-0 text-amber-400"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0Z" />
            <line x1="12" y1="9" x2="12" y2="13" />
            <line x1="12" y1="17" x2="12.01" y2="17" />
          </svg>
          <p className="truncate sm:whitespace-normal">
            <strong className="font-semibold text-amber-300">Demo-Orientierung:</strong>{' '}
            Keine Ableitung von Fahrtüchtigkeit – kein Ersatz für Messgerät oder Rechtsberatung.
          </p>
        </aside>

        {/* ================================================================
            3. TAB-INHALT: RECHNER, KOSTEN & RISIKEN ODER SENSOR (BETA)
           ================================================================ */}
        {activeTab === 'risks' ? (
          <RisksAndCostsTab
            currentPromille={calculation.isWeightValid ? calculation.currentBac : 0}
          />
        ) : activeTab === 'sensor' ? (
          <SensorErrorBoundary>
            <SensorBetaTab
              currentPromille={calculation.isWeightValid ? calculation.currentBac : 0}
            />
          </SensorErrorBoundary>
        ) : (
          <main className="mt-3 grid flex-1 grid-cols-1 gap-4 lg:grid-cols-12">
            {/* ==============================================================
                KOMPAKTE „DEIN PROFIL“-LEISTE (ÜBER DER PARTY-LEISTE)
               ============================================================== */}
            <section
              aria-label="Dein Profil"
              className="vault-fade-in order-1 rounded-2xl border border-slate-800/90 bg-slate-900/85 px-4 py-2.5 shadow-lg shadow-black/25 backdrop-blur-md lg:order-1 lg:col-span-12"
              style={{ animationDelay: '35ms' }}
            >
              <div className="flex flex-wrap items-center gap-x-4 gap-y-2.5">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-semibold uppercase tracking-wider text-cyan-300">
                    Dein Profil
                  </span>
                  {!isPartyMode && (
                    <span className="rounded-full border border-slate-700/80 bg-slate-950/75 px-2 py-0.5 font-mono text-[11px] text-slate-400 tabular-nums">
                      r = {formatDE(calculation.rFactor, 2)}
                    </span>
                  )}
                </div>

                {/* Geschlecht-Toggle (kompakte M / W Pill-Buttons) */}
                <div
                  role="group"
                  aria-label="Geschlecht wählen"
                  className="inline-flex items-center rounded-full border border-slate-800 bg-slate-950/85 p-0.5"
                >
                  {[
                    { key: 'male', short: 'M', label: 'Männlich (r = 0,68)' },
                    { key: 'female', short: 'W', label: 'Weiblich (r = 0,55)' },
                  ].map((item) => {
                    const active = gender === item.key;
                    return (
                      <button
                        key={item.key}
                        type="button"
                        aria-pressed={active}
                        aria-label={item.label}
                        title={item.label}
                        onClick={() => setGender(item.key)}
                        className={`min-h-[38px] min-w-[40px] rounded-full px-3 text-xs font-bold transition-all duration-150 active:scale-95 ${FOCUS_RING_CLASS} ${
                          active
                            ? 'border border-cyan-500/60 bg-cyan-500/20 text-cyan-100 shadow-sm shadow-cyan-500/15'
                            : 'border border-transparent text-slate-400 hover:text-slate-200'
                        }`}
                      >
                        {item.short}
                      </button>
                    );
                  })}
                </div>

                {/* Körpergewicht (− / 75 kg / +) */}
                <div className="flex items-center gap-2">
                  <label
                    htmlFor="profile-weight-input"
                    className="text-xs font-medium text-slate-400"
                  >
                    Gewicht
                  </label>
                  <div
                    className={`inline-flex items-center rounded-xl border bg-slate-950/85 ${
                      calculation.isWeightValid ? 'border-slate-800' : 'border-rose-500/60'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => adjustWeight(-1)}
                      aria-label="Körpergewicht um 1 kg verringern"
                      className={`flex h-10 w-9 items-center justify-center rounded-l-xl text-base font-semibold text-slate-300 transition hover:bg-slate-800/80 hover:text-cyan-300 active:scale-90 ${FOCUS_RING_CLASS}`}
                    >
                      −
                    </button>
                    <div className="flex items-center px-1">
                      <input
                        id="profile-weight-input"
                        type="number"
                        inputMode="decimal"
                        min="1"
                        max="350"
                        step="1"
                        value={weightKg}
                        onChange={(e) => setWeightKg(e.target.value)}
                        aria-label="Körpergewicht in Kilogramm"
                        className={`h-10 w-12 bg-transparent text-center font-mono text-base font-semibold text-slate-100 tabular-nums focus:outline-none ${
                          calculation.isWeightValid ? '' : 'text-rose-300'
                        }`}
                      />
                      <span className="pr-1 font-mono text-xs text-slate-500">kg</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => adjustWeight(1)}
                      aria-label="Körpergewicht um 1 kg erhöhen"
                      className={`flex h-10 w-9 items-center justify-center rounded-r-xl text-base font-semibold text-slate-300 transition hover:bg-slate-800/80 hover:text-cyan-300 active:scale-90 ${FOCUS_RING_CLASS}`}
                    >
                      +
                    </button>
                  </div>
                </div>

                {/* Zeit seit Trinkbeginn (− / 0 Std. / +) */}
                <div className="flex items-center gap-2">
                  <label
                    htmlFor="profile-hours-input"
                    className="text-xs font-medium text-slate-400"
                  >
                    Zeit
                  </label>
                  <div className="inline-flex items-center rounded-xl border border-slate-800 bg-slate-950/85">
                    <button
                      type="button"
                      onClick={() => adjustHours(-0.5)}
                      aria-label="Zeit seit Trinkbeginn um 0,5 Stunden verringern"
                      className={`flex h-10 w-9 items-center justify-center rounded-l-xl text-base font-semibold text-slate-300 transition hover:bg-slate-800/80 hover:text-cyan-300 active:scale-90 ${FOCUS_RING_CLASS}`}
                    >
                      −
                    </button>
                    <div className="flex items-center px-1">
                      <input
                        id="profile-hours-input"
                        type="number"
                        inputMode="decimal"
                        min="0"
                        max="72"
                        step="0.25"
                        value={hoursElapsed}
                        onChange={(e) => {
                          const val = e.target.value;
                          if (val === '' || parseSafeNumber(val, 0) >= 0) {
                            setHoursElapsed(val);
                          }
                        }}
                        aria-label="Zeit seit Beginn des Trinkens in Stunden"
                        className="h-10 w-12 bg-transparent text-center font-mono text-base font-semibold text-slate-100 tabular-nums focus:outline-none"
                      />
                      <span className="pr-1 font-mono text-xs text-slate-500">Std.</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => adjustHours(0.5)}
                      aria-label="Zeit seit Trinkbeginn um 0,5 Stunden erhöhen"
                      className={`flex h-10 w-9 items-center justify-center rounded-r-xl text-base font-semibold text-slate-300 transition hover:bg-slate-800/80 hover:text-cyan-300 active:scale-90 ${FOCUS_RING_CLASS}`}
                    >
                      +
                    </button>
                  </div>
                </div>

                {/* Nur im Profi / Details Modus: Abbau-Faktor direkt daneben */}
                {!isPartyMode && (
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs font-medium text-slate-400">Abbau</span>
                    <div
                      role="group"
                      aria-label="Abbau-Faktor wählen"
                      className="inline-flex flex-wrap items-center gap-1 rounded-xl border border-slate-800 bg-slate-950/85 p-0.5"
                    >
                      {ELIMINATION_PRESETS.map((preset) => {
                        const active = Math.abs(eliminationRate - preset.value) < 0.001;
                        return (
                          <button
                            key={preset.value}
                            type="button"
                            aria-pressed={active}
                            onClick={() => setEliminationRate(preset.value)}
                            className={`min-h-[36px] rounded-lg px-2.5 py-1 font-mono text-xs tabular-nums transition-all duration-150 active:scale-95 ${FOCUS_RING_CLASS} ${
                              active
                                ? 'border border-cyan-500/55 bg-cyan-500/20 font-semibold text-cyan-100'
                                : 'border border-transparent text-slate-400 hover:text-slate-200'
                            }`}
                          >
                            {preset.label} ‰/h
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            </section>

            {/* ==============================================================
                EIN-KLICK-PARTY-LEISTE (DIREKT UNTER „DEIN PROFIL“)
               ============================================================== */}
            <section
              aria-label="Ein-Klick-Party-Leiste"
              className="vault-fade-in order-2 rounded-2xl border border-cyan-500/30 bg-slate-900/90 p-3.5 shadow-xl shadow-black/30 backdrop-blur-md lg:order-2 lg:col-span-12"
              style={{ animationDelay: '55ms' }}
            >
              <div className="mb-2.5 flex min-h-[28px] flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-semibold uppercase tracking-wider text-cyan-300">
                    Ein-Klick-Party-Leiste
                  </span>
                  <span className="hidden text-xs text-slate-400 sm:inline">
                    Antippen zum sofortigen Buchen
                  </span>
                </div>

                {/* Visuelles Feedback-Toast (+1 Bier / Undo) */}
                <div aria-live="polite" className="min-h-[26px]">
                  {actionToast && (
                    <span
                      key={actionToast.id}
                      className={`vault-item-enter inline-flex items-center gap-1.5 rounded-full border px-3 py-0.5 text-xs font-semibold shadow-sm ${
                        actionToast.tone === 'amber'
                          ? 'border-amber-500/45 bg-amber-500/15 text-amber-200'
                          : 'border-cyan-400/50 bg-cyan-500/20 text-cyan-100'
                      }`}
                    >
                      <span
                        className={`h-1.5 w-1.5 rounded-full ${
                          actionToast.tone === 'amber' ? 'bg-amber-400' : 'bg-cyan-300'
                        }`}
                        aria-hidden="true"
                      />
                      {actionToast.text}
                    </span>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-6">
                {PARTY_BAR_DRINKS.map((drink) => (
                  <button
                    key={drink.id}
                    type="button"
                    onClick={() => handleQuickAdd(drink)}
                    className={`group flex min-h-[64px] items-center gap-2.5 rounded-xl border border-slate-700/80 bg-slate-950/85 px-3 py-2.5 text-left hover:bg-cyan-500/15 ${TACTILE_BTN_CLASS} ${FOCUS_RING_CLASS}`}
                  >
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-slate-800 bg-slate-900/90 transition-colors group-hover:border-cyan-500/40">
                      {renderPartyDrinkIcon(drink.icon)}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-sm font-bold text-slate-50 transition-colors group-hover:text-cyan-200">
                        {drink.name}
                      </div>
                      <div className="font-mono text-xs text-slate-400 tabular-nums">
                        {drink.sublabel}
                      </div>
                    </div>
                  </button>
                ))}

                {/* Undo-Button direkt neben den Party-Getränken */}
                <button
                  type="button"
                  onClick={handleUndoLastDrink}
                  disabled={drinks.length === 0}
                  aria-label="Letztes Getränk rückgängig machen"
                  className={`flex min-h-[64px] items-center gap-2.5 rounded-xl border px-3 py-2.5 text-left transition-all duration-200 ${FOCUS_RING_CLASS} ${
                    drinks.length === 0
                      ? 'cursor-not-allowed border-slate-800/80 bg-slate-950/40 text-slate-600'
                      : 'border-amber-500/35 bg-amber-500/10 text-amber-100 hover:border-amber-400/70 hover:bg-amber-500/20 hover:shadow-[0_0_16px_rgba(251,191,36,0.16)] active:scale-95'
                  }`}
                >
                  <div
                    className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border ${
                      drinks.length === 0
                        ? 'border-slate-800 bg-slate-900/50 text-slate-600'
                        : 'border-amber-500/35 bg-amber-500/15 text-amber-300'
                    }`}
                  >
                    <svg
                      className="h-5 w-5"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      aria-hidden="true"
                    >
                      <path d="M9 14 4 9l5-5" />
                      <path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11" />
                    </svg>
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-sm font-bold">Undo</div>
                    <div
                      className={`truncate text-xs ${
                        drinks.length === 0 ? 'text-slate-600' : 'text-amber-200/80'
                      }`}
                    >
                      Letztes löschen
                    </div>
                  </div>
                </button>
              </div>
            </section>

            {/* HERO LINKS: AKTUELLER RICHTWERT (ERGEBNIS-CARD) */}
            <section
              aria-label="Live-Berechnung"
              className="vault-fade-in order-3 flex flex-col justify-between rounded-2xl border border-cyan-500/25 bg-slate-900/90 p-4 shadow-xl shadow-black/30 backdrop-blur-md lg:order-3 lg:col-span-5"
              style={{ animationDelay: '75ms' }}
            >
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-semibold uppercase tracking-wider text-cyan-300/85">
                    Aktueller Richtwert
                  </span>
                  <span
                    className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium transition-colors duration-500 ${calculation.status.badgeClass} ${calculation.status.pulseClass}`}
                  >
                    <span
                      className={`h-2 w-2 rounded-full transition-colors duration-500 ${calculation.status.dotClass}`}
                      aria-hidden="true"
                    />
                    {calculation.status.label}
                  </span>
                </div>

                <div className="mt-2.5 flex items-baseline gap-2">
                  <span
                    className={`font-mono text-5xl font-bold tracking-tight tabular-nums transition-colors duration-500 sm:text-6xl ${calculation.status.valueClass}`}
                  >
                    {calculation.isWeightValid ? formatDE(animatedBac, 2) : '—'}
                  </span>
                  <span className="font-mono text-xl font-medium text-slate-400">‰</span>
                </div>

                {!calculation.isWeightValid && (
                  <p className="mt-1 text-xs text-rose-400">
                    Bitte ein gültiges Körpergewicht (&gt; 0 kg) angeben.
                  </p>
                )}
              </div>

              {/* KPI-Grid: Im Party-Modus entschlackt (2 KPIs), im Profi-Modus alle 3 inkl. Abbau/r */}
              <div
                className={`mt-3.5 grid gap-2.5 ${
                  isPartyMode ? 'grid-cols-2' : 'grid-cols-3'
                }`}
              >
                <div className="rounded-xl border border-slate-800/90 bg-slate-950/75 p-3">
                  <div className="text-[11px] font-medium uppercase tracking-wider text-slate-400">
                    Alkohol
                  </div>
                  <div className="mt-0.5 font-mono text-base font-semibold text-slate-100 tabular-nums sm:text-lg">
                    {formatDE(animatedGrams, 1)}{' '}
                    <span className="text-xs font-normal text-slate-400">g</span>
                  </div>
                </div>

                <div className="rounded-xl border border-slate-800/90 bg-slate-950/75 p-3">
                  <div className="text-[11px] font-medium uppercase tracking-wider text-slate-400">
                    Bis 0,0 ‰
                  </div>
                  <div className="mt-0.5 font-mono text-base font-semibold text-cyan-300 tabular-nums sm:text-lg">
                    {calculation.isWeightValid
                      ? formatDuration(calculation.hoursToZero)
                      : '—'}
                  </div>
                </div>

                {!isPartyMode && (
                  <div className="rounded-xl border border-slate-800/90 bg-slate-950/75 p-3">
                    <div className="text-[11px] font-medium uppercase tracking-wider text-slate-400">
                      Abbau / r
                    </div>
                    <div className="mt-0.5 font-mono text-xs font-semibold text-slate-200 tabular-nums sm:text-sm">
                      {formatDE(calculation.safeRate, 2)} ‰/h
                      <span className="block text-[10px] font-normal text-slate-400">
                        r = {formatDE(calculation.rFactor, 2)}
                      </span>
                    </div>
                  </div>
                )}
              </div>

              {/* Visuelle Status-Skala */}
              <div className="mt-3.5 space-y-1">
                <div className="h-2 w-full overflow-hidden rounded-full bg-slate-800">
                  <div
                    className={`h-full rounded-full transition-all duration-500 ease-out ${calculation.status.barClass}`}
                    style={{ width: `${calculation.isWeightValid ? calculation.gaugePercent : 0}%` }}
                  />
                </div>
                <div className="flex justify-between font-mono text-[11px] text-slate-500 tabular-nums">
                  <span>0,0 ‰</span>
                  <span>0,3 ‰</span>
                  <span>0,5 ‰</span>
                  <span>1,0 ‰</span>
                  <span>1,5+ ‰</span>
                </div>
              </div>
            </section>

            {/* HERO RECHTS: ABBAU-KURVE (ERGEBNIS-CARD) */}
            <DecayCurveChart
              currentPromille={calculation.isWeightValid ? calculation.currentBac : 0}
              decayRate={calculation.safeRate}
              showDetails={!isPartyMode}
              className="order-6 lg:order-4 lg:col-span-7"
            />

            {/* UNTERE ZEILE 1: GETRÄNKE-SUCHE & MANUELL (EINGABE-CARD) */}
            <section
              className="vault-fade-in relative z-30 order-4 rounded-2xl border border-slate-800/90 bg-slate-900/80 p-4 lg:order-5 lg:col-span-6"
              style={{ animationDelay: '150ms' }}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-sm font-semibold tracking-wide text-slate-100">
                  {addMode === 'database' ? 'Getränke-Suche' : 'Eigenes Getränk'}
                </h2>

                <div
                  role="tablist"
                  aria-label="Eingabemodus für Getränke"
                  className="inline-flex rounded-xl border border-slate-800 bg-slate-950/80 p-0.5"
                >
                  <button
                    type="button"
                    role="tab"
                    aria-selected={addMode === 'database'}
                    onClick={() => setAddMode('database')}
                    className={`min-h-[38px] rounded-lg px-3 py-1 text-xs font-medium transition-all duration-150 active:scale-95 ${FOCUS_RING_CLASS} ${
                      addMode === 'database'
                        ? 'border border-cyan-500/40 bg-cyan-500/15 text-cyan-200'
                        : 'border border-transparent text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    Datenbank
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={addMode === 'manual'}
                    onClick={() => setAddMode('manual')}
                    className={`min-h-[38px] rounded-lg px-3 py-1 text-xs font-medium transition-all duration-150 active:scale-95 ${FOCUS_RING_CLASS} ${
                      addMode === 'manual'
                        ? 'border border-cyan-500/40 bg-cyan-500/15 text-cyan-200'
                        : 'border border-transparent text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    Manuell
                  </button>
                </div>
              </div>

              {addMode === 'database' ? (
                <DrinkDatabasePicker onAddDrink={addOrIncrementDrink} />
              ) : (
                <form onSubmit={handleCustomSubmit} className="mt-3 space-y-2.5">
                  <div>
                    <label htmlFor="custom-name" className="sr-only">
                      Getränkename (optional)
                    </label>
                    <input
                      id="custom-name"
                      type="text"
                      maxLength={60}
                      value={customName}
                      onChange={(e) => setCustomName(e.target.value)}
                      placeholder="Name (optional, z. B. Gin Tonic)"
                      className={`min-h-[48px] w-full rounded-xl border border-slate-800 bg-slate-950/80 px-3 py-2 text-base text-slate-100 transition placeholder:text-slate-500 ${FOCUS_RING_CLASS}`}
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <div className="relative">
                      <label htmlFor="custom-volume" className="sr-only">
                        Volumen in ml
                      </label>
                      <input
                        id="custom-volume"
                        type="number"
                        inputMode="decimal"
                        min="1"
                        max="10000"
                        step="1"
                        value={customVolume}
                        onChange={(e) => setCustomVolume(e.target.value)}
                        placeholder="330"
                        className={`min-h-[48px] w-full rounded-xl border border-slate-800 bg-slate-950/80 px-3 py-2 pr-10 font-mono text-base text-slate-100 tabular-nums transition ${FOCUS_RING_CLASS}`}
                      />
                      <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 font-mono text-xs text-slate-500">
                        ml
                      </span>
                    </div>

                    <div className="relative">
                      <label htmlFor="custom-count" className="sr-only">
                        Anzahl
                      </label>
                      <input
                        id="custom-count"
                        type="number"
                        inputMode="numeric"
                        min="1"
                        max="100"
                        step="1"
                        value={customCount}
                        onChange={(e) => setCustomCount(e.target.value)}
                        placeholder="1"
                        className={`min-h-[48px] w-full rounded-xl border border-slate-800 bg-slate-950/80 px-3 py-2 pr-8 font-mono text-base text-slate-100 tabular-nums transition ${FOCUS_RING_CLASS}`}
                      />
                      <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 font-mono text-xs text-slate-500">
                        ×
                      </span>
                    </div>
                  </div>

                  {/* Vol.-% mit dunklen Vault-Stepper-Buttons */}
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => adjustCustomAbv(-0.5)}
                      aria-label="Alkoholgehalt um 0,5 % verringern"
                      className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-slate-700/80 bg-slate-900 text-lg font-semibold text-slate-200 transition-all duration-200 hover:border-cyan-500/60 hover:bg-slate-800/90 hover:text-cyan-300 active:scale-95 ${FOCUS_RING_CLASS}`}
                    >
                      −
                    </button>
                    <div className="relative flex-1">
                      <label htmlFor="custom-abv" className="sr-only">
                        Alkoholgehalt in Vol.-%
                      </label>
                      <input
                        id="custom-abv"
                        type="number"
                        inputMode="decimal"
                        min="0"
                        max="100"
                        step="0.5"
                        value={customAbv}
                        onChange={(e) => setCustomAbv(e.target.value)}
                        placeholder="5.0"
                        className={`min-h-[48px] w-full rounded-xl border border-slate-800 bg-slate-950/80 px-3 py-2 pr-14 text-center font-mono text-base text-slate-100 tabular-nums transition ${FOCUS_RING_CLASS}`}
                      />
                      <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 font-mono text-xs text-slate-500">
                        % Vol.
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => adjustCustomAbv(0.5)}
                      aria-label="Alkoholgehalt um 0,5 % erhöhen"
                      className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-slate-700/80 bg-slate-900 text-lg font-semibold text-slate-200 transition-all duration-200 hover:border-cyan-500/60 hover:bg-slate-800/90 hover:text-cyan-300 active:scale-95 ${FOCUS_RING_CLASS}`}
                    >
                      +
                    </button>
                  </div>

                  {formError && (
                    <p role="alert" className="text-xs text-rose-400">
                      {formError}
                    </p>
                  )}

                  <button
                    type="submit"
                    className={`inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl border border-cyan-500/50 bg-cyan-500/20 px-4 py-2.5 text-sm font-semibold text-cyan-100 hover:bg-cyan-500/30 ${TACTILE_BTN_CLASS} ${FOCUS_RING_CLASS}`}
                  >
                    <svg
                      className="h-4 w-4"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      aria-hidden="true"
                    >
                      <line x1="12" y1="5" x2="12" y2="19" />
                      <line x1="5" y1="12" x2="19" y2="12" />
                    </svg>
                    <span>Zur Liste hinzufügen</span>
                  </button>
                </form>
              )}
            </section>

            {/* UNTERE ZEILE 2: KONSUMIERTE GETRÄNKE (EINGABE-/LISTEN-CARD) */}
            <section
              className="vault-fade-in relative z-10 order-5 flex flex-col rounded-2xl border border-slate-800/90 bg-slate-900/80 p-4 lg:order-6 lg:col-span-6"
              style={{ animationDelay: '190ms' }}
            >
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-sm font-semibold tracking-wide text-slate-100">
                  Konsumierte Getränke
                </h2>
                <span className="rounded-full border border-slate-700/80 bg-slate-950/70 px-2.5 py-0.5 font-mono text-xs text-slate-300 tabular-nums">
                  {calculation.totalDrinksCount}{' '}
                  {calculation.totalDrinksCount === 1 ? 'Getränk' : 'Getränke'}
                </span>
              </div>

              {drinks.length === 0 ? (
                <div className="mt-3 flex min-h-[180px] flex-1 flex-col items-center justify-center rounded-xl border border-dashed border-slate-800 bg-slate-950/40 px-4 py-6 text-center">
                  <div className="flex h-11 w-11 items-center justify-center rounded-full border border-slate-800 bg-slate-900 text-slate-500">
                    <svg
                      className="h-5 w-5"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.7"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      aria-hidden="true"
                    >
                      <path d="M8 22h8" />
                      <path d="M12 15v7" />
                      <path d="M5 3h14l-1.5 8.5a5.5 5.5 0 0 1-11 0L5 3Z" />
                    </svg>
                  </div>
                  <p className="mt-2.5 text-sm font-medium text-slate-300">
                    Noch keine Getränke erfasst
                  </p>
                  <p className="mt-1 max-w-[240px] text-xs text-slate-500">
                    Tippe oben auf ein Party-Getränk oder suche in der Datenbank.
                  </p>
                </div>
              ) : (
                <ul className="mt-3 max-h-[340px] flex-1 space-y-2 overflow-y-auto pr-1">
                  {drinks.map((drink) => {
                    const grams = calcPureAlcoholGrams(drink.volumeMl, drink.abv, drink.count);
                    const isExiting = isResetting || exitingIds.has(drink.id);
                    return (
                      <li
                        key={drink.id}
                        className={`flex items-center justify-between gap-2.5 rounded-xl border border-slate-800/90 bg-slate-950/75 p-3 transition-colors duration-200 hover:border-slate-700 ${
                          isExiting ? 'vault-item-exit' : 'vault-item-enter'
                        }`}
                      >
                        <div className="min-w-0 flex-1">
                          <div className="truncate text-sm font-medium text-slate-100">
                            {drink.name}
                          </div>
                          <div className="mt-0.5 flex flex-wrap items-center gap-x-1.5 gap-y-0.5 font-mono text-xs text-slate-400 tabular-nums">
                            <span>{formatDE(drink.volumeMl, 0)} ml</span>
                            <span className="text-slate-600">·</span>
                            <span>{formatDE(drink.abv, 1)} %</span>
                            <span className="text-slate-600">·</span>
                            <span className="text-cyan-300/90">{formatDE(grams, 1)} g</span>
                          </div>
                        </div>

                        <div className="flex shrink-0 items-center gap-1.5">
                          <div className="flex items-center rounded-xl border border-slate-800 bg-slate-900">
                            <button
                              type="button"
                              onClick={() => handleUpdateCount(drink.id, -1)}
                              className={`flex h-11 w-11 items-center justify-center rounded-l-xl text-base text-slate-200 transition-all duration-200 hover:text-cyan-300 active:scale-90 ${FOCUS_RING_CLASS}`}
                              aria-label={`Menge von ${drink.name} verringern`}
                            >
                              −
                            </button>
                            <span className="min-w-[1.75rem] text-center font-mono text-sm font-semibold text-slate-100 tabular-nums">
                              {drink.count}
                            </span>
                            <button
                              type="button"
                              onClick={() => handleUpdateCount(drink.id, 1)}
                              className={`flex h-11 w-11 items-center justify-center rounded-r-xl text-base text-slate-200 transition-all duration-200 hover:text-cyan-300 active:scale-90 ${FOCUS_RING_CLASS}`}
                              aria-label={`Menge von ${drink.name} erhöhen`}
                            >
                              +
                            </button>
                          </div>

                          <button
                            type="button"
                            onClick={() => handleDeleteDrink(drink.id)}
                            className={`flex h-11 w-11 items-center justify-center rounded-xl border border-slate-800 bg-slate-900 text-slate-400 transition-all duration-200 hover:border-rose-500/40 hover:bg-rose-500/10 hover:text-rose-400 active:scale-95 ${FOCUS_RING_CLASS}`}
                            aria-label={`${drink.name} entfernen`}
                          >
                            <svg
                              className="h-4 w-4"
                              viewBox="0 0 24 24"
                              fill="none"
                              stroke="currentColor"
                              strokeWidth="2"
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              aria-hidden="true"
                            >
                              <path d="M3 6h18" />
                              <path d="M8 6V4h8v2" />
                              <path d="M19 6l-1 14H6L5 6" />
                            </svg>
                          </button>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}

              {/* Formel-Fußzeile nur im Profi / Details Modus sichtbar */}
              {!isPartyMode && (
                <div className="mt-3 border-t border-slate-800/80 pt-2.5 font-mono text-[11px] text-slate-500">
                  Formel: c = max(0, m / (Gewicht × r) − Abbau × Zeit)
                </div>
              )}
            </section>
          </main>
        )}
      </div>
    </div>
  );
}
