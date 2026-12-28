import { useEffect, useId, useRef } from 'react';
import { SYSTEM_META, SYSTEM_ORDER, colorFor } from './twinMeta.js';

function Part({ id, score, selected, isolate, onSelect, label, className = '', children }) {
  const activate = () => onSelect(id);
  const keyActivate = (event) => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      activate();
    }
  };
  const dimmed = isolate && selected && selected !== id;
  return (
    <g
      role="button"
      tabIndex="0"
      aria-label={`${label}: ${Math.round(score)}%`}
      aria-pressed={selected === id}
      className={`body-part ${className} ${selected === id ? 'selected' : ''} ${dimmed ? 'dimmed' : ''}`}
      style={{
        '--part-color': colorFor(score),
        '--glow-radius': `${2 + (100 - score) * 0.08}px`,
        opacity: dimmed ? 0.14 : 1
      }}
      onClick={activate}
      onKeyDown={keyActivate}
    >
      {children}
    </g>
  );
}

const CALLOUT_LAYOUT = {
  front: {
    nervous: { ax: 240, ay: 66, lx: 382, ly: 66, side: 'right' },
    respiratory: { ax: 282, ay: 222, lx: 392, ly: 206, side: 'right' },
    cardio: { ax: 252, ay: 248, lx: 392, ly: 266, side: 'right' },
    digestive: { ax: 236, ay: 342, lx: 392, ly: 344, side: 'right' },
    muscular: { ax: 162, ay: 245, lx: 84, ly: 224, side: 'left' },
    skeletal: { ax: 198, ay: 422, lx: 84, ly: 416, side: 'left' }
  },
  back: {
    nervous: { ax: 240, ay: 108, lx: 388, ly: 96, side: 'right' },
    respiratory: { ax: 282, ay: 230, lx: 392, ly: 214, side: 'right' },
    cardio: { ax: 240, ay: 262, lx: 392, ly: 274, side: 'right' },
    digestive: { ax: 268, ay: 334, lx: 392, ly: 344, side: 'right' },
    muscular: { ax: 170, ay: 240, lx: 84, ly: 224, side: 'left' },
    skeletal: { ax: 236, ay: 396, lx: 84, ly: 396, side: 'left' }
  }
};

export default function BodyTwin({
  scores = {},
  view = 'front',
  mode = 'internal',
  selected,
  isolate = false,
  showPins = true,
  compact = false,
  onSelect = () => {},
  restingHr = 72,
  hrv = 65,
  postureRisk = 20,
  energy = 80
}) {
  const uid = useId().replace(/:/g, '');
  const svgRef = useRef(null);

  const safe = {
    nervous: Number(scores.nervous ?? 85),
    cardio: Number(scores.cardio ?? 85),
    respiratory: Number(scores.respiratory ?? 85),
    digestive: Number(scores.digestive ?? 85),
    skeletal: Number(scores.skeletal ?? 85),
    muscular: Number(scores.muscular ?? 85)
  };

  const cNervous = colorFor(safe.nervous);
  const cCardio = colorFor(safe.cardio);
  const cResp = colorFor(safe.respiratory);
  const cDigest = colorFor(safe.digestive);
  const cSkeletal = colorFor(safe.skeletal);
  const cMuscular = colorFor(safe.muscular);

  const heartbeat = Math.max(0.45, Math.min(1.4, 60 / Math.max(38, restingHr)));
  const breath = Math.max(2.0, 4.6 - safe.respiratory / 38);
  const sway = Math.max(0, Math.min(8, postureRisk * 0.085));
  const postureTilt = mode === 'external' ? Math.min(5, Math.max(0, (postureRisk - 25) * 0.09)) : 0;

  useEffect(() => {
    if (!svgRef.current) return;
    svgRef.current.style.setProperty('--heartbeat', `${heartbeat}s`);
    svgRef.current.style.setProperty('--breath', `${breath}s`);
    svgRef.current.style.setProperty('--sway', `${sway}deg`);
  }, [heartbeat, breath, sway]);

  const isInternal = mode === 'internal';
  const skinOpacity = isInternal ? 0.34 : 0.98;
  const organOpacity = isInternal ? 0.94 : 0.14;
  const muscleOpacity = isInternal ? 0.42 : 0.56;
  const auraOpacity = Math.min(0.42, 0.06 + (energy / 100) * 0.28);
  const auraColor = energy >= 75 ? '#3CE6B5' : energy >= 50 ? '#E0A948' : '#F04454';
  const skinGrad = isInternal ? `url(#${uid}skinXray)` : `url(#${uid}skinRealistic)`;
  const limbGrad = isInternal ? `url(#${uid}skinXray)` : `url(#${uid}limbRealistic)`;
  const pins = CALLOUT_LAYOUT[view] || CALLOUT_LAYOUT.front;

  return (
    <div className={`vector-twin vector-twin-${view} vector-twin-${mode} ${compact ? 'compact' : ''}`}>
      <svg
        ref={svgRef}
        viewBox="0 0 480 730"
        role="img"
        aria-label={`Anatomical human digital twin, ${view} view, ${mode} mode`}
      >
        <defs>
          <radialGradient id={`${uid}aura`} cx="50%" cy="46%" r="52%">
            <stop offset="0%" stopColor={auraColor} stopOpacity={auraOpacity} />
            <stop offset="55%" stopColor={auraColor} stopOpacity={auraOpacity * 0.35} />
            <stop offset="100%" stopColor={auraColor} stopOpacity="0" />
          </radialGradient>

          {/* Realistic volumetric skin shading with warm subsurface highlights */}
          <radialGradient id={`${uid}skinHead`} cx="44%" cy="34%" r="62%">
            <stop offset="0%" stopColor="#F0CBB1" />
            <stop offset="48%" stopColor="#CC997B" />
            <stop offset="82%" stopColor="#94654D" />
            <stop offset="100%" stopColor="#5D3C2E" />
          </radialGradient>

          <linearGradient id={`${uid}skinRealistic`} x1="0.18" y1="0.05" x2="0.88" y2="0.95">
            <stop offset="0%" stopColor="#E9BFA3" />
            <stop offset="35%" stopColor="#C99679" />
            <stop offset="72%" stopColor="#9D6C54" />
            <stop offset="100%" stopColor="#614033" />
          </linearGradient>

          <linearGradient id={`${uid}limbRealistic`} x1="0" y1="0" x2="1" y2="0.8">
            <stop offset="0%" stopColor="#E4B89B" />
            <stop offset="45%" stopColor="#BC896C" />
            <stop offset="100%" stopColor="#6D4839" />
          </linearGradient>

          <linearGradient id={`${uid}skinXray`} x1="0.1" y1="0" x2="0.9" y2="1">
            <stop offset="0%" stopColor="#7EAEC4" stopOpacity="0.45" />
            <stop offset="50%" stopColor="#3B6278" stopOpacity="0.28" />
            <stop offset="100%" stopColor="#1B3042" stopOpacity="0.52" />
          </linearGradient>

          <linearGradient id={`${uid}boneIvory`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#F4EFE4" />
            <stop offset="55%" stopColor={cSkeletal} />
            <stop offset="100%" stopColor="#7C8D9C" />
          </linearGradient>

          <radialGradient id={`${uid}heartGrad`} cx="40%" cy="35%" r="65%">
            <stop offset="0%" stopColor="#FF9CA6" />
            <stop offset="42%" stopColor={cCardio} />
            <stop offset="100%" stopColor="#6D1322" />
          </radialGradient>

          <linearGradient id={`${uid}lungGrad`} x1="0" y1="0" x2="0.8" y2="1">
            <stop offset="0%" stopColor="#D9FFF5" stopOpacity="0.9" />
            <stop offset="40%" stopColor={cResp} stopOpacity="0.82" />
            <stop offset="100%" stopColor="#1A4F4D" stopOpacity="0.78" />
          </linearGradient>

          <linearGradient id={`${uid}digestGrad`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#F2DFB4" stopOpacity="0.88" />
            <stop offset="50%" stopColor={cDigest} stopOpacity="0.85" />
            <stop offset="100%" stopColor="#664A20" stopOpacity="0.82" />
          </linearGradient>

          <linearGradient id={`${uid}muscleReal`} x1="0.2" y1="0" x2="0.8" y2="1">
            <stop offset="0%" stopColor={isInternal ? cMuscular : '#B8695B'} stopOpacity="0.92" />
            <stop offset="55%" stopColor={isInternal ? cMuscular : '#8C433B'} stopOpacity="0.78" />
            <stop offset="100%" stopColor="#461E1C" stopOpacity="0.85" />
          </linearGradient>

          <linearGradient id={`${uid}scanBeam`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#3CE6B5" stopOpacity="0" />
            <stop offset="50%" stopColor="#3CE6B5" stopOpacity="0.24" />
            <stop offset="100%" stopColor="#3CE6B5" stopOpacity="0" />
          </linearGradient>

          <filter id={`${uid}glow`} x="-25%" y="-25%" width="150%" height="150%">
            <feGaussianBlur stdDeviation="2.6" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>

          <filter id={`${uid}strongGlow`} x="-40%" y="-40%" width="180%" height="180%">
            <feGaussianBlur stdDeviation="4.8" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>

          <clipPath id={`${uid}bodyClip`}>
            <path d="M240 28 C216 28 202 44 202 72 C202 104 214 128 224 134 L222 158 C206 168 178 175 154 186 C135 195 123 216 116 250 L96 346 L81 430 L74 470 L94 474 L112 414 L136 330 L152 268 L168 354 L164 438 L156 542 L166 644 L158 688 L192 690 L196 640 L214 538 L228 452 L240 444 L252 452 L266 538 L284 640 L288 690 L322 688 L314 644 L324 542 L316 438 L312 354 L328 268 L344 330 L368 414 L386 474 L406 470 L399 430 L384 346 L364 250 C357 216 345 195 326 186 C302 175 274 168 258 158 L256 134 C266 128 278 104 278 72 C278 44 264 28 240 28Z" />
          </clipPath>
        </defs>

        {/* Ambient Biometric Field & Telemetry Grid */}
        <ellipse cx="240" cy="360" rx="190" ry="320" fill={`url(#${uid}aura)`} />
        <g stroke="#648399" strokeOpacity="0.13" strokeWidth="1">
          <line x1="240" y1="16" x2="240" y2="708" strokeDasharray="3 8" />
          <line x1="62" y1="176" x2="418" y2="176" strokeDasharray="2 10" />
          <line x1="56" y1="360" x2="424" y2="360" strokeDasharray="2 10" />
          <line x1="78" y1="538" x2="402" y2="538" strokeDasharray="2 10" />
          <circle cx="240" cy="360" r="196" fill="none" strokeOpacity="0.06" />
        </g>

        {/* Ground Calibration Shadow */}
        <ellipse cx="240" cy="696" rx="92" ry="14" fill="#030710" opacity="0.72" />
        <ellipse cx="240" cy="696" rx="116" ry="18" fill="none" stroke={auraColor} strokeOpacity="0.22" strokeWidth="1" strokeDasharray="4 8" />

        {/* Main Body Assembly (tilts subtly in external mode if postureRisk is high) */}
        <g style={{ transformOrigin: '240px 440px', transform: postureTilt ? `rotate(${postureTilt}deg)` : undefined }}>

          {/* 1. REALISTIC SCULPTED HUMAN BODY BASE */}
          <g className="body-silhouette" opacity={skinOpacity}>
            {/* Ears */}
            <path d="M204 70 C197 67 195 79 199 90 C201 94 205 94 206 90Z M276 70 C283 67 285 79 281 90 C279 94 275 94 274 90Z" fill={limbGrad} stroke="#8D9FAE" strokeOpacity="0.35" strokeWidth="1" />

            {/* Neck & Trapezius Base */}
            <path
              d="M219 118 C219 138 214 152 194 166 L286 166 C266 152 261 138 261 118Z"
              fill={skinGrad}
              stroke="#9AB0C2"
              strokeOpacity={isInternal ? 0.55 : 0.3}
              strokeWidth="1.2"
            />

            {/* Head / Cranium / Jawline */}
            <path
              d="M240 28 C218 28 203 44 203 68 C203 87 208 106 218 119 C226 128 233 132 240 132 C247 132 254 128 262 119 C272 106 277 87 277 68 C277 44 262 28 240 28Z"
              fill={isInternal ? `url(#${uid}skinXray)` : `url(#${uid}skinHead)`}
              stroke="#B2C4D4"
              strokeOpacity={isInternal ? 0.65 : 0.35}
              strokeWidth="1.4"
            />

            {/* Torso + Pelvis Sculpted Silhouette */}
            <path
              d="M196 165 C172 169 149 178 138 194 C128 209 124 234 128 256 C133 274 146 286 158 282 L168 338 C172 362 174 388 168 416 C163 434 158 449 162 468 C178 486 212 496 240 496 C268 496 302 486 318 468 C322 449 317 434 312 416 C306 388 308 362 312 338 L322 282 C334 286 347 274 352 256 C356 234 352 209 342 194 C331 178 308 169 284 165 Z"
              fill={skinGrad}
              stroke="#9AB0C2"
              strokeOpacity={isInternal ? 0.55 : 0.32}
              strokeWidth="1.4"
            />

            {/* Left & Right Arms (Deltoid -> Bicep -> Forearm -> Sculpted Hand) */}
            <path
              d="M136 196 C120 208 113 232 115 262 C116 282 118 300 112 318 C104 345 93 376 87 408 C84 422 83 436 86 444 L103 446 C110 426 121 398 131 368 C138 345 147 318 153 288 C156 270 155 245 149 224 Z"
              fill={limbGrad}
              stroke="#9AB0C2"
              strokeOpacity={isInternal ? 0.5 : 0.28}
              strokeWidth="1.2"
            />
            <path
              d="M344 196 C360 208 367 232 365 262 C364 282 362 300 368 318 C376 345 387 376 393 408 C396 422 397 436 394 444 L377 446 C370 426 359 398 349 368 C342 345 333 318 327 288 C324 270 325 245 331 224 Z"
              fill={limbGrad}
              stroke="#9AB0C2"
              strokeOpacity={isInternal ? 0.5 : 0.28}
              strokeWidth="1.2"
            />

            {/* Hands with Thumb + Finger Contour */}
            <path
              d="M86 443 C79 451 75 462 76 474 L78 494 C79 499 84 499 85 493 L86 478 L88 499 C89 505 94 505 94 498 L95 480 L97 498 C98 503 102 502 102 495 L103 476 L106 485 C109 489 113 486 111 478 L108 460 C106 452 104 447 102 444 Z"
              fill={limbGrad}
              stroke="#9AB0C2"
              strokeOpacity={isInternal ? 0.45 : 0.28}
              strokeWidth="1"
            />
            <path
              d="M394 443 C401 451 405 462 404 474 L402 494 C401 499 396 499 395 493 L394 478 L392 499 C391 505 386 505 386 498 L385 480 L383 498 C382 503 378 502 378 495 L377 476 L374 485 C371 489 367 486 369 478 L372 460 C374 452 376 447 378 444 Z"
              fill={limbGrad}
              stroke="#9AB0C2"
              strokeOpacity={isInternal ? 0.45 : 0.28}
              strokeWidth="1"
            />

            {/* Left & Right Legs (Thigh -> Knee -> Calf -> Ankle -> Foot) */}
            <path
              d="M163 462 C154 488 152 522 158 558 C162 578 164 595 162 618 C160 644 166 668 171 686 L195 686 C199 664 205 636 206 608 C207 585 205 568 209 548 C216 516 227 488 232 468 L194 466 Z"
              fill={limbGrad}
              stroke="#9AB0C2"
              strokeOpacity={isInternal ? 0.5 : 0.28}
              strokeWidth="1.2"
            />
            <path
              d="M317 462 C326 488 328 522 322 558 C318 578 316 595 318 618 C320 644 314 668 309 686 L285 686 C281 664 275 636 274 608 C273 585 275 568 271 548 C264 516 253 488 248 468 L286 466 Z"
              fill={limbGrad}
              stroke="#9AB0C2"
              strokeOpacity={isInternal ? 0.5 : 0.28}
              strokeWidth="1.2"
            />

            {/* Feet */}
            <path
              d="M170 682 C164 694 156 704 155 712 C155 717 162 719 175 719 L196 717 C200 715 200 706 196 684 Z M310 682 C316 694 324 704 325 712 C325 717 318 719 305 719 L284 717 C280 715 280 706 284 684 Z"
              fill={limbGrad}
              stroke="#9AB0C2"
              strokeOpacity={isInternal ? 0.45 : 0.28}
              strokeWidth="1"
            />

            {/* Anatomical Surface Landmarks (Clavicles, Sternum, Linea Alba, Kneecaps, Sternocleidomastoid) */}
            <g fill="none" stroke={isInternal ? '#A8D0E6' : '#5F3C2D'} strokeLinecap="round" opacity={isInternal ? 0.32 : 0.45}>
              {view === 'front' ? (
                <>
                  <path d="M222 126 Q230 150 238 168 M258 126 Q250 150 242 168" strokeWidth="1.4" />
                  <path d="M236 170 C216 172 192 178 168 184 M244 170 C264 172 288 178 312 184" strokeWidth="1.8" />
                  <path d="M240 176 L240 342" strokeWidth="1.1" opacity="0.55" />
                  <path d="M180 568 Q189 560 198 568 M282 568 Q291 560 300 568" strokeWidth="1.5" />
                  {/* Subtle sculpted facial contours (front) */}
                  <path d="M214 67 Q224 63 232 67 M248 67 Q256 63 266 67" strokeWidth="1.6" />
                  <path d="M218 74 Q224 77 230 74 M250 74 Q256 77 262 74" strokeWidth="1.2" />
                  <path d="M240 69 L238 89 Q240 92 243 89" strokeWidth="1.2" />
                  <path d="M229 104 Q240 109 251 104" strokeWidth="1.3" />
                  <path d="M214 96 Q220 118 240 124 Q260 118 266 96" strokeWidth="0.9" opacity="0.45" />
                </>
              ) : (
                <>
                  {/* Hair / Occipital contour + Scapulae + Spine groove (back) */}
                  <path d="M207 68 C207 40 220 30 240 30 C260 30 273 40 273 68 C268 85 256 98 240 98 C224 98 212 85 207 68Z" fill={isInternal ? 'none' : '#261D1A'} fillOpacity="0.32" strokeWidth="1" />
                  <path d="M240 120 L240 432" strokeWidth="1.6" opacity="0.6" />
                  <path d="M182 198 C176 224 185 252 204 260 M298 198 C304 224 295 252 276 260" strokeWidth="1.5" />
                  <path d="M174 440 Q206 472 240 448 Q274 472 306 440" strokeWidth="1.5" />
                  <path d="M176 575 Q186 572 196 575 M284 575 Q294 572 304 575" strokeWidth="1.3" />
                </>
              )}
            </g>
          </g>

          {/* 2. ANATOMICAL SYSTEMS (FRONT OR BACK) */}
          {view === 'front' ? (
            <>
              {/* MUSCULAR SYSTEM (Front) */}
              <Part id="muscular" score={safe.muscular} selected={selected} isolate={isolate} onSelect={onSelect} label="Muscular system: pectorals, deltoids, abs, arms & quads">
                <g opacity={muscleOpacity} filter={selected === 'muscular' ? `url(#${uid}glow)` : undefined}>
                  {/* Pectorals */}
                  <path d="M238 184 C214 178 180 184 166 206 C160 224 174 246 198 253 C218 258 233 248 238 232Z" fill={`url(#${uid}muscleReal)`} stroke={cMuscular} strokeOpacity="0.55" strokeWidth="1.2" />
                  <path d="M242 184 C266 178 300 184 314 206 C320 224 306 246 282 253 C262 258 247 248 242 232Z" fill={`url(#${uid}muscleReal)`} stroke={cMuscular} strokeOpacity="0.55" strokeWidth="1.2" />
                  {/* Deltoids */}
                  <path d="M164 180 C142 182 128 200 128 222 C128 240 140 250 156 244 C166 238 172 216 168 192Z" fill={`url(#${uid}muscleReal)`} stroke={cMuscular} strokeOpacity="0.5" strokeWidth="1.1" />
                  <path d="M316 180 C338 182 352 200 352 222 C352 240 340 250 324 244 C314 238 308 216 312 192Z" fill={`url(#${uid}muscleReal)`} stroke={cMuscular} strokeOpacity="0.5" strokeWidth="1.1" />
                  {/* Biceps & Forearms */}
                  <path d="M132 248 C120 272 116 302 122 326 C128 334 139 332 146 314 C152 292 150 264 142 248Z" fill={`url(#${uid}muscleReal)`} stroke={cMuscular} strokeOpacity="0.45" strokeWidth="1" />
                  <path d="M348 248 C360 272 364 302 358 326 C352 334 341 332 334 314 C328 292 330 264 338 248Z" fill={`url(#${uid}muscleReal)`} stroke={cMuscular} strokeOpacity="0.45" strokeWidth="1" />
                  <path d="M116 332 C104 358 96 394 94 426 L108 428 C118 400 128 368 134 340Z" fill={`url(#${uid}muscleReal)`} stroke={cMuscular} strokeOpacity="0.4" strokeWidth="1" />
                  <path d="M364 332 C376 358 384 394 386 426 L372 428 C362 400 352 368 346 340Z" fill={`url(#${uid}muscleReal)`} stroke={cMuscular} strokeOpacity="0.4" strokeWidth="1" />
                  {/* Rectus Abdominis 6-pack + Obliques */}
                  {[264, 298, 332].map((y) => (
                    <g key={y}>
                      <rect x="208" y={y} width="27" height="27" rx="8" fill={`url(#${uid}muscleReal)`} stroke={cMuscular} strokeOpacity="0.4" strokeWidth="1" />
                      <rect x="245" y={y} width="27" height="27" rx="8" fill={`url(#${uid}muscleReal)`} stroke={cMuscular} strokeOpacity="0.4" strokeWidth="1" />
                    </g>
                  ))}
                  <path d="M174 268 C178 308 182 352 178 394 L198 384 C202 346 200 302 196 268Z M306 268 C302 308 298 352 302 394 L282 384 C278 346 280 302 284 268Z" fill={`url(#${uid}muscleReal)`} opacity="0.65" />
                  {/* Quadriceps & Calves */}
                  <path d="M174 448 C164 476 162 518 172 554 C180 566 196 564 204 544 C212 512 214 476 206 452Z" fill={`url(#${uid}muscleReal)`} stroke={cMuscular} strokeOpacity="0.55" strokeWidth="1.2" />
                  <path d="M306 448 C316 476 318 518 308 554 C300 566 284 564 276 544 C268 512 266 476 274 452Z" fill={`url(#${uid}muscleReal)`} stroke={cMuscular} strokeOpacity="0.55" strokeWidth="1.2" />
                  <path d="M172 582 C164 606 164 638 174 662 L194 660 C200 632 200 602 192 582Z M308 582 C316 606 316 638 306 662 L286 660 C280 632 280 602 288 582Z" fill={`url(#${uid}muscleReal)`} stroke={cMuscular} strokeOpacity="0.45" strokeWidth="1" />
                  {/* Muscle striation fiber highlights */}
                  <g stroke="#FFE5DC" strokeOpacity="0.22" strokeWidth="1" fill="none">
                    <path d="M176 212 Q204 222 232 214 M176 226 Q204 236 232 228 M304 212 Q276 222 248 214 M304 226 Q276 236 248 228" />
                    <path d="M186 468 L184 542 M198 470 L194 542 M294 468 L296 542 M282 470 L286 542" />
                  </g>
                </g>
              </Part>

              {/* SKELETAL SYSTEM (Front: Cranium, Clavicles, Ribcage, Spine, Pelvis, Limb Bones) */}
              <Part id="skeletal" score={safe.skeletal} selected={selected} isolate={isolate} onSelect={onSelect} label="Skeletal system: skull, ribcage, spine, pelvis & long bones">
                <g opacity={isInternal ? 0.88 : 0.14} filter={`url(#${uid}glow)`} fill="none" stroke={`url(#${uid}boneIvory)`} strokeLinecap="round">
                  {/* Skull & Jaw */}
                  <path d="M216 68 C216 44 226 36 240 36 C254 36 264 44 264 68 C264 84 256 96 252 108 Q240 120 228 108 C224 96 216 84 216 68Z" strokeWidth="2.4" />
                  <circle cx="229" cy="70" r="5" strokeWidth="1.5" />
                  <circle cx="251" cy="70" r="5" strokeWidth="1.5" />
                  {/* Clavicles & Sternum */}
                  <path d="M240 172 C216 172 186 178 158 188 M240 172 C264 172 294 178 322 188" strokeWidth="3.5" />
                  <path d="M240 172 L240 278" strokeWidth="5.5" />
                  {/* Articulated Ribcage (9 pairs) */}
                  {[186, 199, 212, 225, 238, 251, 264, 277, 290].map((y, idx) => {
                    const w = 36 + Math.sin((idx / 8) * Math.PI) * 32;
                    return (
                      <g key={y} strokeWidth="2.4" opacity={0.85 - idx * 0.04}>
                        <path d={`M238 ${y} C${234 - w * 0.65} ${y - 6} ${240 - w} ${y + 10} ${240 - w * 0.82} ${y + 22}`} />
                        <path d={`M242 ${y} C${246 + w * 0.65} ${y - 6} ${240 + w} ${y + 10} ${240 + w * 0.82} ${y + 22}`} />
                      </g>
                    );
                  })}
                  {/* Lumbar Spine & Pelvis */}
                  <path d="M240 282 L240 426" strokeWidth="6" strokeDasharray="7 4" />
                  <path d="M240 404 C210 398 180 412 174 442 C188 468 214 474 240 462 C266 474 292 468 306 442 C300 412 270 398 240 404Z" strokeWidth="3.5" />
                  {/* Arm & Leg Long Bones */}
                  <path d="M150 194 L132 316 L102 436 M330 194 L348 316 L378 436" strokeWidth="3.8" />
                  <path d="M188 450 L186 566 L184 680 M292 450 L294 566 L296 680" strokeWidth="4.8" />
                  <circle cx="186" cy="566" r="5" fill={cSkeletal} strokeWidth="1.5" />
                  <circle cx="294" cy="566" r="5" fill={cSkeletal} strokeWidth="1.5" />
                </g>
              </Part>

              {/* RESPIRATORY SYSTEM (Front: Trachea, Bronchi, Lobed Lungs, Diaphragm) */}
              <Part id="respiratory" score={safe.respiratory} selected={selected} isolate={isolate} onSelect={onSelect} label="Respiratory system: trachea, bronchi & lungs">
                <g className="lungs-breathe" style={{ transformOrigin: '240px 238px' }} opacity={organOpacity} filter={`url(#${uid}glow)`}>
                  {/* Right Lung (3 lobes, anatomical left side of viewer) */}
                  <path
                    d="M232 184 C206 184 182 208 178 246 C175 276 182 300 206 298 C222 296 232 280 232 258 Z"
                    fill={`url(#${uid}lungGrad)`}
                    stroke={cResp}
                    strokeWidth="1.5"
                  />
                  {/* Left Lung (2 lobes + cardiac notch) */}
                  <path
                    d="M248 184 C274 184 298 208 302 246 C305 276 298 300 274 298 C264 297 258 282 260 268 C262 252 252 244 248 232 Z"
                    fill={`url(#${uid}lungGrad)`}
                    stroke={cResp}
                    strokeWidth="1.5"
                  />
                  {/* Trachea & Bronchial Tree */}
                  <g fill="none" stroke="#E9FFF9" strokeLinecap="round" opacity="0.72">
                    <path d="M240 138 L240 202" strokeWidth="4.5" strokeDasharray="3 2" />
                    <path d="M240 202 L214 224 L196 250 M214 224 L208 266 M240 202 L268 224 L286 250 M268 224 L276 266" strokeWidth="2" />
                    <path d="M196 250 L186 274 M196 250 L204 278 M286 250 L294 274 M286 250 L278 278" strokeWidth="1.2" opacity="0.7" />
                  </g>
                  {/* Diaphragm curve */}
                  <path d="M178 304 Q240 282 302 304" fill="none" stroke={cResp} strokeWidth="2.5" strokeOpacity="0.65" />
                </g>
              </Part>

              {/* DIGESTIVE SYSTEM (Front: Esophagus, Liver, Stomach, Colon & Small Intestine) */}
              <Part id="digestive" score={safe.digestive} selected={selected} isolate={isolate} onSelect={onSelect} label="Digestive system: stomach, liver & intestinal tract">
                <g opacity={organOpacity} filter={`url(#${uid}glow)`}>
                  {/* Esophagus */}
                  <path d="M240 144 L239 302" fill="none" stroke={cDigest} strokeWidth="4" strokeOpacity="0.6" />
                  {/* Liver Silhouette (anatomical right = viewer left) */}
                  <path d="M188 306 C188 294 214 292 238 300 C236 318 214 328 190 328 C184 322 184 312 188 306Z" fill={cDigest} fillOpacity="0.42" stroke={cDigest} strokeWidth="1.2" />
                  {/* J-Shaped Stomach */}
                  <path d="M240 302 C258 298 282 308 282 328 C282 346 262 354 242 346 C232 342 230 326 240 302Z" fill={`url(#${uid}digestGrad)`} stroke={cDigest} strokeWidth="1.5" />
                  {/* Large Intestine Frame */}
                  <path
                    d="M194 402 L192 350 Q240 342 288 352 L286 404 Q266 420 242 418"
                    fill="none"
                    stroke={cDigest}
                    strokeWidth="12"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeOpacity="0.58"
                  />
                  {/* Coiled Small Intestine */}
                  <path
                    d="M210 364 Q240 356 270 364 Q240 374 210 378 Q240 388 270 390 Q240 400 212 400"
                    fill="none"
                    stroke="#FFF4DA"
                    strokeWidth="4.5"
                    strokeLinecap="round"
                    strokeOpacity="0.56"
                  />
                </g>
              </Part>

              {/* CARDIOVASCULAR SYSTEM (Front: Anatomical Heart, Aortic Arch, Carotid & Systemic Vessels) */}
              <Part id="cardio" score={safe.cardio} selected={selected} isolate={isolate} onSelect={onSelect} label="Cardiovascular system: heart, aorta & major arteries">
                <g opacity={isInternal ? 0.98 : 0.18}>
                  {/* Systemic Arterial & Venous Tree */}
                  <g fill="none" stroke={cCardio} strokeLinecap="round" opacity={isInternal ? 0.62 : 0.25}>
                    <path d="M246 216 L246 132 M234 216 L234 132" strokeWidth="2.4" />
                    <path d="M240 220 C206 196 168 196 146 218 L124 316 L100 434" strokeWidth="2.2" />
                    <path d="M240 220 C274 196 312 196 334 218 L356 316 L380 434" strokeWidth="2.2" />
                    <path d="M242 268 L242 414 L204 468 L192 568 L186 672 M242 414 L276 468 L288 568 L294 672" strokeWidth="2.8" />
                  </g>
                  {/* Animated Beating Anatomical Heart (slightly left of midline) */}
                  <g className="heart-pulse" style={{ transformOrigin: '248px 248px' }} filter={`url(#${uid}strongGlow)`}>
                    {/* Aortic Arch + Superior Vena Cava */}
                    <path d="M244 226 C244 206 262 204 264 222" fill="none" stroke="#FF8D99" strokeWidth="5.5" strokeLinecap="round" />
                    <path d="M232 212 L235 236" fill="none" stroke="#80B7FF" strokeWidth="4.5" strokeLinecap="round" />
                    {/* Ventricular Muscle Silhouette (Apex pointing down-left) */}
                    <path
                      d="M242 224 C228 224 222 238 228 254 C236 270 256 278 266 276 C276 273 276 254 268 238 C262 228 252 224 242 224Z"
                      fill={`url(#${uid}heartGrad)`}
                      stroke="#FFD2D8"
                      strokeOpacity="0.65"
                      strokeWidth="1.2"
                    />
                    {/* Coronary Artery Branch */}
                    <path d="M246 232 L252 252 L262 268 M252 252 L240 260" fill="none" stroke="#FFE3E6" strokeWidth="1.3" opacity="0.72" />
                  </g>
                </g>
              </Part>

              {/* NERVOUS SYSTEM (Front: Cerebral Cortex, Spinal Cord, Brachial & Sciatic Nerves) */}
              <Part id="nervous" score={safe.nervous} selected={selected} isolate={isolate} onSelect={onSelect} label="Nervous system: cerebral cortex, spinal cord & peripheral nerves">
                <g opacity={isInternal ? 0.94 : 0.16} filter={`url(#${uid}glow)`} className={safe.nervous < 50 ? 'nervous-flicker' : ''}>
                  {/* Left & Right Cerebral Hemispheres */}
                  <path
                    d="M238 40 C220 40 210 52 211 70 C212 84 222 92 238 90 Z"
                    fill={cNervous}
                    fillOpacity="0.66"
                    stroke="#E8FFF9"
                    strokeOpacity="0.7"
                    strokeWidth="1.2"
                  />
                  <path
                    d="M242 40 C260 40 270 52 269 70 C268 84 258 92 242 90 Z"
                    fill={cNervous}
                    fillOpacity="0.66"
                    stroke="#E8FFF9"
                    strokeOpacity="0.7"
                    strokeWidth="1.2"
                  />
                  {/* Cortical Gyri Folds */}
                  <path d="M218 56 Q228 50 235 60 M216 72 Q226 68 234 78 M262 56 Q252 50 245 60 M264 72 Q254 68 246 78" fill="none" stroke="#FFFFFF" strokeOpacity="0.55" strokeWidth="1.3" />
                  {/* Brainstem + Spinal Cord + Brachial & Sciatic Nerves */}
                  <g fill="none" stroke={cNervous} strokeLinecap="round">
                    <path d="M240 90 L240 408" strokeWidth="3.2" />
                    <path d="M240 164 C210 176 164 188 142 222 L120 318 L96 440" strokeWidth="1.6" strokeOpacity="0.82" />
                    <path d="M240 164 C270 176 316 188 338 222 L360 318 L384 440" strokeWidth="1.6" strokeOpacity="0.82" />
                    <path d="M240 388 C216 416 196 446 188 502 L182 652 M240 388 C264 416 284 446 292 502 L298 652" strokeWidth="1.7" strokeOpacity="0.8" />
                  </g>
                  {/* Neural Synaptic Pulse Dots */}
                  <circle cx="240" cy="148" r="3" fill="#FFFFFF" className="neural-node" />
                  <circle cx="240" cy="240" r="2.5" fill="#FFFFFF" className="neural-node" />
                  <circle cx="240" cy="340" r="2.5" fill="#FFFFFF" className="neural-node" />
                </g>
              </Part>
            </>
          ) : (
            <>
              {/* BACK VIEW ANATOMY */}
              {/* MUSCULAR (Back: Traps, Rear Delts, Lats, Triceps, Glutes, Hamstrings, Calves) */}
              <Part id="muscular" score={safe.muscular} selected={selected} isolate={isolate} onSelect={onSelect} label="Muscular system: trapezius, lats, glutes & hamstrings">
                <g opacity={muscleOpacity} filter={selected === 'muscular' ? `url(#${uid}glow)` : undefined}>
                  {/* Trapezius Diamond */}
                  <path d="M240 138 L178 184 L214 236 L240 264 L266 236 L302 184 Z" fill={`url(#${uid}muscleReal)`} stroke={cMuscular} strokeOpacity="0.55" strokeWidth="1.2" />
                  {/* Latissimus Dorsi V-Taper */}
                  <path d="M174 206 C158 232 162 284 184 328 L236 334 L228 248 Z" fill={`url(#${uid}muscleReal)`} stroke={cMuscular} strokeOpacity="0.5" strokeWidth="1.1" />
                  <path d="M306 206 C322 232 318 284 296 328 L244 334 L252 248 Z" fill={`url(#${uid}muscleReal)`} stroke={cMuscular} strokeOpacity="0.5" strokeWidth="1.1" />
                  {/* Rear Delts & Triceps */}
                  <path d="M164 182 C140 186 128 206 132 232 L156 244 Z M316 182 C340 186 352 206 348 232 L324 244 Z" fill={`url(#${uid}muscleReal)`} stroke={cMuscular} strokeOpacity="0.45" strokeWidth="1" />
                  <path d="M132 246 C118 274 118 308 128 328 L146 314 C150 288 148 262 142 246Z M348 246 C362 274 362 308 352 328 L334 314 C330 288 332 262 338 246Z" fill={`url(#${uid}muscleReal)`} />
                  {/* Gluteus Maximus */}
                  <path d="M174 406 C164 432 166 468 188 482 C210 492 232 480 238 452 L238 412 Z" fill={`url(#${uid}muscleReal)`} stroke={cMuscular} strokeOpacity="0.55" strokeWidth="1.2" />
                  <path d="M306 406 C316 432 314 468 292 482 C270 492 248 480 242 452 L242 412 Z" fill={`url(#${uid}muscleReal)`} stroke={cMuscular} strokeOpacity="0.55" strokeWidth="1.2" />
                  {/* Hamstrings & Twin-Headed Gastrocnemius Calves */}
                  <path d="M170 486 C164 514 166 548 176 566 L206 562 C212 536 212 504 204 484Z M310 486 C316 514 314 548 304 566 L274 562 C268 536 268 504 276 484Z" fill={`url(#${uid}muscleReal)`} stroke={cMuscular} strokeOpacity="0.45" strokeWidth="1" />
                  <path d="M170 582 C160 606 162 632 174 646 L194 644 C202 626 202 602 192 582Z M310 582 C320 606 318 632 306 646 L286 644 C278 626 278 602 288 582Z" fill={`url(#${uid}muscleReal)`} stroke={cMuscular} strokeOpacity="0.45" strokeWidth="1" />
                </g>
              </Part>

              {/* SKELETAL (Back: 24-Vertebra Spine, Scapulae, Posterior Ribcage, Pelvis) */}
              <Part id="skeletal" score={safe.skeletal} selected={selected} isolate={isolate} onSelect={onSelect} label="Skeletal system: spinal vertebrae, scapulae & pelvis">
                <g className="spine-sway" style={{ transformOrigin: '240px 310px' }} opacity={isInternal ? 0.92 : 0.22} filter={`url(#${uid}glow)`} fill="none" stroke={`url(#${uid}boneIvory)`}>
                  {/* Scapulae */}
                  <path d="M178 192 L214 198 L206 254 Z M302 192 L266 198 L274 254 Z" strokeWidth="2.5" fill={cSkeletal} fillOpacity="0.14" />
                  {/* Posterior Ribs */}
                  {[194, 212, 230, 248, 266, 284].map((y, i) => (
                    <path key={y} d={`M${176 + i * 2} ${y + 10} Q240 ${y - 6} ${304 - i * 2} ${y + 10}`} strokeWidth="2.2" opacity="0.6" />
                  ))}
                  {/* Full Vertebral Column (20 segments) */}
                  <path d="M240 124 L240 434" strokeWidth="6" />
                  {Array.from({ length: 18 }, (_, i) => 136 + i * 16).map((y) => (
                    <rect key={y} x="232" y={y} width="16" height="9" rx="3" fill={cSkeletal} fillOpacity="0.72" stroke="#F4EFE4" strokeWidth="0.9" />
                  ))}
                  {/* Sacrum & Iliac Crest */}
                  <path d="M240 412 C210 404 178 416 174 446 C192 472 288 472 306 446 C302 416 270 404 240 412Z" strokeWidth="3.5" />
                </g>
              </Part>

              {/* RESPIRATORY (Back: Posterior Lung Fields) */}
              <Part id="respiratory" score={safe.respiratory} selected={selected} isolate={isolate} onSelect={onSelect} label="Posterior lungs and rib expansion">
                <g className="lungs-breathe" style={{ transformOrigin: '240px 238px' }} opacity={organOpacity * 0.85} filter={`url(#${uid}glow)`}>
                  <path d="M230 186 C202 188 180 212 178 250 C176 282 186 302 212 298 C226 294 232 276 230 186Z" fill={`url(#${uid}lungGrad)`} />
                  <path d="M250 186 C278 188 300 212 302 250 C304 282 294 302 268 298 C254 294 248 276 250 186Z" fill={`url(#${uid}lungGrad)`} />
                </g>
              </Part>

              {/* CARDIOVASCULAR (Back: Descending Thoracic/Abdominal Aorta & Vena Cava) */}
              <Part id="cardio" score={safe.cardio} selected={selected} isolate={isolate} onSelect={onSelect} label="Descending aorta and dorsal vascular network">
                <g className="heart-pulse" style={{ transformOrigin: '240px 270px' }} opacity={organOpacity} fill="none" stroke={cCardio} strokeLinecap="round" filter={`url(#${uid}glow)`}>
                  <path d="M236 168 L236 420" strokeWidth="5" />
                  <path d="M236 228 C202 238 170 258 148 290 M236 228 C270 238 302 258 324 290" strokeWidth="2.4" />
                  <path d="M236 420 L194 490 L186 640 M236 420 L282 490 L292 640" strokeWidth="2.6" />
                </g>
              </Part>

              {/* DIGESTIVE / RENAL (Back: Left & Right Kidneys + Ureters) */}
              <Part id="digestive" score={safe.digestive} selected={selected} isolate={isolate} onSelect={onSelect} label="Kidneys and renal filtration">
                <g opacity={organOpacity} filter={`url(#${uid}glow)`}>
                  {/* Left Kidney (slightly higher) & Right Kidney */}
                  <path d="M214 316 C196 312 186 326 188 344 C190 362 204 370 216 364 C222 360 220 348 214 340 C210 334 220 322 214 316Z" fill={`url(#${uid}digestGrad)`} stroke={cDigest} strokeWidth="1.5" />
                  <path d="M266 324 C284 320 294 334 292 352 C290 370 276 378 264 372 C258 368 260 356 266 348 C270 342 260 328 266 324Z" fill={`url(#${uid}digestGrad)`} stroke={cDigest} strokeWidth="1.5" />
                  <path d="M216 348 L224 426 M264 356 L256 426" fill="none" stroke={cDigest} strokeWidth="2" strokeOpacity="0.65" />
                </g>
              </Part>

              {/* NERVOUS (Back: Cerebellum, Spinal Cord & Thoracic/Sciatic Nerve Roots) */}
              <Part id="nervous" score={safe.nervous} selected={selected} isolate={isolate} onSelect={onSelect} label="Spinal cord and dorsal nerve roots">
                <g opacity={isInternal ? 0.94 : 0.18} filter={`url(#${uid}glow)`} className={safe.nervous < 50 ? 'nervous-flicker' : ''} fill="none" stroke={cNervous} strokeLinecap="round">
                  <ellipse cx="240" cy="84" rx="22" ry="16" fill={cNervous} fillOpacity="0.45" strokeWidth="1.4" />
                  <path d="M240 98 L240 404" strokeWidth="3.5" />
                  {[172, 210, 248, 286, 328, 366].map((y) => (
                    <path key={y} d={`M240 ${y} Q206 ${y + 14} 174 ${y + 28} M240 ${y} Q274 ${y + 14} 306 ${y + 28}`} strokeWidth="1.3" strokeOpacity="0.72" />
                  ))}
                  <path d="M240 398 C214 432 194 472 186 558 M240 398 C266 432 286 472 294 558" strokeWidth="2" />
                </g>
              </Part>
            </>
          )}

          {/* Biometric Scan Sweeper */}
          <rect x="64" y="24" width="352" height="24" fill={`url(#${uid}scanBeam)`} clipPath={`url(#${uid}bodyClip)`} className="twin-scan-beam" />
        </g>

        {/* External Mode Posture & Aura Ring */}
        {mode === 'external' && (
          <g pointerEvents="none">
            <ellipse cx="240" cy="364" rx="166" ry="322" fill="none" stroke={auraColor} strokeWidth="1.6" strokeDasharray="6 10" opacity={Math.min(0.75, auraOpacity * 1.8)} />
            {postureRisk > 35 && (
              <g transform="translate(240, 360)">
                <circle r="24" fill="#F04454" fillOpacity="0.18" stroke="#F04454" strokeOpacity="0.65" strokeDasharray="3 4" />
                <text y="38" textAnchor="middle" fill="#F04454" fontSize="9" fontWeight="700" letterSpacing="1">
                  POSTURE STRAIN {Math.round(postureRisk)}%
                </text>
              </g>
            )}
          </g>
        )}

        {/* Interactive Callout Pins & Percentage Badges */}
        {showPins && !compact && (
          <g className="twin-callouts">
            {SYSTEM_ORDER.map((id) => {
              const cfg = pins[id];
              const pct = Math.round(safe[id]);
              const clr = colorFor(pct);
              const isSelected = selected === id;
              const isLeft = cfg.side === 'left';
              const badgeWidth = 110;
              const boxX = isLeft ? 4 : 366;
              const lineX = isLeft ? boxX + badgeWidth : boxX;
              return (
                <g
                  key={id}
                  className={`callout-pin ${isSelected ? 'active' : ''}`}
                  onClick={() => onSelect(id)}
                  style={{ cursor: 'pointer' }}
                >
                  <polyline
                    points={`${cfg.ax},${cfg.ay} ${isLeft ? lineX + 7 : lineX - 7},${cfg.ly} ${lineX},${cfg.ly}`}
                    fill="none"
                    stroke={clr}
                    strokeOpacity={isSelected ? 0.95 : 0.42}
                    strokeWidth={isSelected ? 1.6 : 1}
                    strokeDasharray={isSelected ? undefined : '2 3'}
                  />
                  <circle cx={cfg.ax} cy={cfg.ay} r={isSelected ? 4.5 : 3} fill={clr} />
                  {isSelected && <circle cx={cfg.ax} cy={cfg.ay} r="8" fill="none" stroke={clr} strokeOpacity="0.55" />}
                  <rect
                    x={boxX}
                    y={cfg.ly - 15}
                    width={badgeWidth}
                    height="29"
                    rx="5"
                    fill={isSelected ? 'rgba(17, 26, 44, 0.96)' : 'rgba(9, 14, 26, 0.84)'}
                    stroke={clr}
                    strokeOpacity={isSelected ? 0.95 : 0.35}
                    strokeWidth={isSelected ? 1.4 : 1}
                  />
                  <text x={boxX + 8} y={cfg.ly + 3} fill="#CBD5E1" fontSize="8" fontWeight="650" letterSpacing="0.35">
                    {SYSTEM_META[id].short.toUpperCase()}
                  </text>
                  <text x={boxX + badgeWidth - 7} y={cfg.ly + 4} textAnchor="end" fill={clr} fontSize="11" fontWeight="800" fontFamily="var(--font-mono)">
                    {pct}%
                  </text>
                </g>
              );
            })}
          </g>
        )}
      </svg>

      {/* Live Biometric Telemetry & Legend Footer */}
      {!compact && (
        <div className="twin-hud-footer">
          <div className="ecg-strip" aria-label="Live heart rate telemetry">
            <svg viewBox="0 0 120 24" className="ecg-wave" aria-hidden="true">
              <path
                d="M0 13 H18 L24 13 L28 5 L33 20 L38 2 L43 16 L47 13 H70 L76 13 L80 5 L85 20 L90 2 L95 16 L99 13 H120"
                fill="none"
                stroke={cCardio}
                strokeWidth="1.6"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
            <div className="telemetry-pills">
              <span><b>{Math.round(restingHr)}</b> BPM</span>
              <span><b>{Math.round(hrv)}</b> ms HRV</span>
              <span>Posture Risk <b>{Math.round(postureRisk)}%</b></span>
              <span>Vitality <b>{Math.round(energy)}%</b></span>
            </div>
          </div>
          <div className="twin-legend" aria-label="Score legend">
            <span><i style={{ background: '#3CE6B5' }} />Optimal 80-100%</span>
            <span><i style={{ background: '#E0A948' }} />Watch 50-79%</span>
            <span><i style={{ background: '#F04454' }} />Critical 0-49%</span>
          </div>
        </div>
      )}
    </div>
  );
}
