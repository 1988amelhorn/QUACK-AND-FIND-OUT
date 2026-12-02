import React, { useState } from 'react';

interface PortraitProps {
  kind:
    | 'quack_norris'
    | 'the_legend'
    | 'diane'
    | 'throat_goat_josh'
    | 'sandwich_supreme'
    | 'don_raccoone'
    | 'duckling'
    | 'goose'
    | 'professor'
    | 'trash_king'
    | 'alien_raccoon'
    | string;
  size?: number;
  className?: string;
}

const BOSS_PORTRAIT_URLS: Record<string, string> = {
  quack_norris: '/assets/ui/pete_portrait.png',
  pete: '/assets/ui/pete_portrait.png',
  the_pink_menace: '/assets/bosses/portrait_pink_menace.png',
  captain_carrot: '/assets/bosses/portrait_captain_carrot.png',
  neon_overlord: '/assets/bosses/portrait_neon_overlord.png',
  canyon_outlaw: '/assets/bosses/portrait_canyon_outlaw.png',
  the_legend: '/assets/bosses/portrait_the_legend.png',
  lavender_lunatic: '/assets/bosses/portrait_lavender_lunatic.png',
  drift_queen: '/assets/bosses/portrait_drift_queen.png',
  pond_guardian: '/assets/bosses/portrait_pond_guardian.png',
  professor_four: '/assets/bosses/portrait_professor_four.png',
  the_final_boss: '/assets/bosses/portrait_the_final_boss.png',
  diane: '/assets/bosses/portrait_diane.png',
  throat_goat_josh: '/assets/bosses/portrait_throat_goat_josh.png',
  sandwich_supreme: '/assets/bosses/portrait_sandwich_supreme.png',
};

export const CartoonPortrait: React.FC<PortraitProps> = ({ kind, size = 84, className = '' }) => {
  const [imgFailed, setImgFailed] = useState(false);

  const imgUrl = BOSS_PORTRAIT_URLS[kind];
  if (imgUrl && !imgFailed) {
    return (
      <div
        style={{ width: size, height: size }}
        className={`relative shrink-0 overflow-hidden rounded-full border-3 border-[#1a1109] bg-[#fef3c7] shadow-[0_3px_0_#1a1109] ${className}`}
      >
        <img
          src={imgUrl}
          alt={kind}
          referrerPolicy="no-referrer"
          onError={() => setImgFailed(true)}
          className="h-full w-full object-cover object-top"
        />
      </div>
    );
  }

  const isLegend = kind === 'the_legend';
  const isDiane = kind === 'diane';
  const isGoat = kind === 'throat_goat_josh';
  const isSandwich = kind === 'sandwich_supreme';
  const isRaccoon =
    !isGoat &&
    !isLegend &&
    !isDiane &&
    !isSandwich &&
    (kind.includes('raccoon') || kind === 'trash_king' || kind === 'big_rig' || kind === 'mecha_raccoon');
  const isGoose = kind.includes('goose');
  const isDuckling = kind === 'duckling';
  const isAlexander = kind === 'alexander';

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 100 100"
      className={`shrink-0 ${className}`}
      aria-label={kind}
    >
      <circle
        cx="50"
        cy="50"
        r="46"
        fill={
          isLegend
            ? '#f97316'
            : isDiane
              ? '#06b6d4'
              : isGoat
                ? '#7c3aed'
                : isSandwich
                  ? '#f59e0b'
                  : isRaccoon
                    ? '#4b5563'
                    : isGoose
                      ? '#cbd5e1'
                      : '#fde68a'
        }
        stroke="#1a1109"
        strokeWidth="4"
      />

      {isLegend ? (
        <g>
          <circle cx="50" cy="46" r="24" fill="#c68b59" stroke="#1a1109" strokeWidth="3.5" />
          <rect x="30" y="39" width="16" height="9" rx="2" fill="#111827" />
          <rect x="54" y="39" width="16" height="9" rx="2" fill="#111827" />
          <line x1="46" y1="43" x2="54" y2="43" stroke="#111827" strokeWidth="3" />
          <circle cx="50" cy="79" r="11" fill="#facc15" stroke="#1a1109" strokeWidth="3" />
          <circle cx="24" cy="64" r="11" fill="#ef4444" stroke="#1a1109" strokeWidth="3" />
          <circle cx="76" cy="64" r="11" fill="#ef4444" stroke="#1a1109" strokeWidth="3" />
        </g>
      ) : isDiane ? (
        <g>
          <path d="M26 30 Q18 60 24 80 M34 24 Q24 56 30 78 M66 24 Q76 56 70 78 M74 30 Q82 60 76 80" stroke="#18181b" strokeWidth="6" strokeLinecap="round" fill="none" />
          <circle cx="50" cy="48" r="22" fill="#8d5524" stroke="#1a1109" strokeWidth="3.5" />
          <rect x="32" y="42" width="15" height="9" fill="#fff" stroke="#111827" strokeWidth="2.5" />
          <rect x="53" y="42" width="15" height="9" fill="#fff" stroke="#111827" strokeWidth="2.5" />
          <rect x="28" y="69" width="44" height="18" rx="4" fill="#18181b" stroke="#1a1109" strokeWidth="3" />
          <rect x="35" y="73" width="14" height="7" fill="#facc15" />
        </g>
      ) : isSandwich ? (
        <g>
          <rect x="24" y="12" width="52" height="22" rx="4" fill="#b45309" stroke="#1a1109" strokeWidth="3" />
          <rect x="28" y="16" width="44" height="14" rx="2" fill="#fde68a" />
          <circle cx="50" cy="50" r="21" fill="#f1c27d" stroke="#1a1109" strokeWidth="3.5" />
          <rect x="28" y="69" width="44" height="20" rx="5" fill="#1f2937" stroke="#1a1109" strokeWidth="3" />
          <polygon points="46,70 54,70 50,88" fill="#dc2626" />
        </g>
      ) : isGoat ? (
        <g>
          {/* Curved Goat Horns */}
          <path d="M30 34 Q14 14 26 8 Q35 16 38 30" fill="#d97706" stroke="#1a1109" strokeWidth="3.5" strokeLinejoin="round" />
          <path d="M70 34 Q86 14 74 8 Q65 16 62 30" fill="#d97706" stroke="#1a1109" strokeWidth="3.5" strokeLinejoin="round" />
          {/* Pink Visor */}
          <ellipse cx="50" cy="30" rx="26" ry="7" fill="#ec4899" stroke="#1a1109" strokeWidth="3" />
          {/* Head */}
          <circle cx="50" cy="52" r="24" fill="#e2e8f0" stroke="#1a1109" strokeWidth="3.8" />
          {/* Goat Eyes with Horizontal Pupils */}
          <circle cx="39" cy="48" r="5.5" fill="#fef08a" stroke="#1a1109" strokeWidth="2.5" />
          <circle cx="61" cy="48" r="5.5" fill="#fef08a" stroke="#1a1109" strokeWidth="2.5" />
          <rect x="35" y="46.5" width="8" height="3" fill="#1a1109" />
          <rect x="57" y="46.5" width="8" height="3" fill="#1a1109" />
          {/* Snout & Goatee */}
          <ellipse cx="50" cy="64" rx="14" ry="9" fill="#f8fafc" stroke="#1a1109" strokeWidth="2.8" />
          <polygon points="43,72 50,89 57,72" fill="#78350f" stroke="#1a1109" strokeWidth="2.8" strokeLinejoin="round" />
        </g>
      ) : isRaccoon ? (
        <g>
          {/* Ears */}
          <polygon points="22,32 16,10 38,22" fill="#6b7280" stroke="#1a1109" strokeWidth="3.5" strokeLinejoin="round" />
          <polygon points="78,32 84,10 62,22" fill="#6b7280" stroke="#1a1109" strokeWidth="3.5" strokeLinejoin="round" />
          {/* Head */}
          <circle cx="50" cy="54" r="28" fill="#71717a" stroke="#1a1109" strokeWidth="3.5" />
          {/* Bandit mask */}
          <ellipse cx="50" cy="50" rx="24" ry="10" fill="#18181b" />
          <circle cx="39" cy="50" r="4.5" fill="#fef08a" />
          <circle cx="61" cy="50" r="4.5" fill="#fef08a" />
          <circle cx="40" cy="50" r="2" fill="#dc2626" />
          <circle cx="62" cy="50" r="2" fill="#dc2626" />
          {/* Snout */}
          <ellipse cx="50" cy="65" rx="11" ry="7" fill="#e5e7eb" stroke="#1a1109" strokeWidth="2.5" />
          <circle cx="50" cy="62" r="3.5" fill="#1a1109" />
          {kind === 'trash_king' ? (
            <polygon points="30,30 26,12 41,22 50,8 59,22 74,12 70,30" fill="#facc15" stroke="#1a1109" strokeWidth="3" strokeLinejoin="round" />
          ) : (
            <g>
              <ellipse cx="50" cy="28" rx="26" ry="6" fill="#18181b" stroke="#1a1109" strokeWidth="3" />
              <rect x="33" y="13" width="34" height="15" rx="4" fill="#27272a" stroke="#1a1109" strokeWidth="3" />
            </g>
          )}
        </g>
      ) : (
        <g>
          <circle
            cx="50"
            cy="53"
            r={isDuckling ? 24 : 28}
            fill={isGoose ? '#1c1917' : isDuckling ? '#fde047' : isAlexander ? '#fef9c3' : '#ffffff'}
            stroke="#1a1109"
            strokeWidth="3.8"
          />
          {isAlexander ? (
            <polygon points="34,28 31,11 43,21 50,8 57,21 69,11 66,28" fill="#facc15" stroke="#1a1109" strokeWidth="3" strokeLinejoin="round" />
          ) : (
            <path d="M44 25 L38 12 L49 22 L54 11 L58 25" fill={isGoose ? '#1c1917' : '#ffffff'} stroke="#1a1109" strokeWidth="3" strokeLinejoin="round" />
          )}
          {!isGoose && !isDuckling && (
            <path d="M23 41 Q50 36 77 41 L77 49 Q50 44 23 49 Z" fill={kind === 'professor' ? '#3b82f6' : isAlexander ? '#7c3aed' : '#dc2626'} stroke="#1a1109" strokeWidth="2.8" />
          )}
          <circle cx="39" cy="51" r="5.5" fill="#ffffff" stroke="#1a1109" strokeWidth="2.5" />
          <circle cx="61" cy="51" r="5.5" fill="#ffffff" stroke="#1a1109" strokeWidth="2.5" />
          <circle cx="40.5" cy="51" r="2.3" fill={isGoose ? '#dc2626' : '#1a1109'} />
          <circle cx="62.5" cy="51" r="2.3" fill={isGoose ? '#dc2626' : '#1a1109'} />
          {!isDuckling && (
            <g stroke="#1a1109" strokeWidth="3.5" strokeLinecap="round">
              <line x1="31" y1="42" x2="45" y2="46" />
              <line x1="69" y1="42" x2="55" y2="46" />
            </g>
          )}
          <ellipse cx="52" cy="66" rx="18" ry="8.5" fill="#ff7e1a" stroke="#1a1109" strokeWidth="3.2" />
          <path d="M36 66 Q52 71 67 65" fill="none" stroke="#1a1109" strokeWidth="2.4" />
          {isGoose && (
            <g>
              <rect x="31" y="45" width="16" height="10" rx="2" fill="#111827" stroke="#facc15" strokeWidth="1.5" />
              <rect x="53" y="45" width="16" height="10" rx="2" fill="#111827" stroke="#facc15" strokeWidth="1.5" />
            </g>
          )}
        </g>
      )}
    </svg>
  );
};
