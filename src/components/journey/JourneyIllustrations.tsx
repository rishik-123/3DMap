import type { ReactNode } from 'react';

interface IllustrationProps {
  stage: 'hero' | number;
  className?: string;
}

const FRAME = 'w-full h-full select-none';

function ArchBackdrop({ children }: { children: ReactNode }) {
  return (
    <svg
      viewBox="0 0 240 160"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={FRAME}
      aria-hidden="true"
    >
      <rect x="8" y="8" width="224" height="144" rx="16" fill="#F4EDE0" stroke="#DDD2BE" strokeWidth="1.2" />
      <path
        d="M52 140V74C52 38 82 22 120 22C158 22 188 38 188 74V140"
        fill="#FAF6EE"
        stroke="#C5A467"
        strokeWidth="1.2"
        strokeOpacity="0.65"
      />
      <line x1="36" y1="140" x2="204" y2="140" stroke="#C5A467" strokeWidth="1.2" strokeOpacity="0.5" />
      {children}
    </svg>
  );
}

export function JourneyIllustration({ stage, className = '' }: IllustrationProps) {
  return (
    <div className={`aspect-[3/2] w-full max-w-[230px] mx-auto ${className}`}>
      {stage === 'hero' && (
        <ArchBackdrop>
          {/* Opening Hero: Twin flanking arches & central lantern */}
          <path d="M76 140V84C76 60 95 46 120 46C145 46 164 60 164 84V140" stroke="#163329" strokeWidth="1.8" />
          <path d="M98 140V102C98 89 108 80 120 80C132 80 142 89 142 102V140" fill="#163329" fillOpacity="0.08" stroke="#163329" strokeWidth="1.5" />
          <line x1="120" y1="22" x2="120" y2="54" stroke="#9A7B3E" strokeWidth="1.4" />
          <path d="M113 60L120 52L127 60L124 72H116L113 60Z" fill="#C5A467" fillOpacity="0.35" stroke="#9A7B3E" strokeWidth="1.4" />
          <circle cx="120" cy="63" r="2.5" fill="#163329" />
        </ArchBackdrop>
      )}

      {stage === 1 && (
        <ArchBackdrop>
          {/* 01 Entry in Saifee Masjid Marol Premises: Grand Fatemi entrance arch & walkway */}
          <path d="M74 140V76C74 52 94 38 120 38C146 38 166 52 166 76V140" stroke="#163329" strokeWidth="1.8" />
          <path d="M96 140V88C96 72 106 62 120 62C134 62 144 72 144 88V140" stroke="#9A7B3E" strokeWidth="1.5" />
          <line x1="120" y1="106" x2="120" y2="140" stroke="#C5A467" strokeWidth="1.3" strokeDasharray="3 3" />
          <path d="M108 140L116 116H124L132 140" fill="#163329" fillOpacity="0.1" />
        </ArchBackdrop>
      )}

      {stage === 2 && (
        <ArchBackdrop>
          {/* 02 Luggage: Secure baggage at Gurfat Building */}
          <rect x="78" y="68" width="84" height="58" rx="10" fill="#FAF6EE" stroke="#163329" strokeWidth="1.8" />
          <path d="M104 68V58C104 53 108 49 113 49H127C132 49 136 53 136 58V68" stroke="#9A7B3E" strokeWidth="1.7" />
          <line x1="96" y1="68" x2="96" y2="126" stroke="#C5A467" strokeWidth="1.5" />
          <line x1="144" y1="68" x2="144" y2="126" stroke="#C5A467" strokeWidth="1.5" />
          <circle cx="101" cy="130" r="5" fill="#163329" />
          <circle cx="139" cy="130" r="5" fill="#163329" />
        </ArchBackdrop>
      )}

      {stage === 3 && (
        <ArchBackdrop>
          {/* 03 Valid pass: Pass card at the masjid entrance */}
          <path d="M74 136V78C74 56 92 42 120 42C148 42 166 56 166 78V136" fill="#163329" fillOpacity="0.06" stroke="#163329" strokeWidth="1.8" />
          <rect x="92" y="70" width="56" height="38" rx="6" fill="#FAF6EE" stroke="#9A7B3E" strokeWidth="1.6" />
          <circle cx="108" cy="84" r="6" fill="#C5A467" fillOpacity="0.35" stroke="#9A7B3E" strokeWidth="1.3" />
          <line x1="119" y1="80" x2="139" y2="80" stroke="#163329" strokeWidth="1.5" strokeLinecap="round" />
          <line x1="119" y1="90" x2="134" y2="90" stroke="#3D5248" strokeWidth="1.3" strokeLinecap="round" />
        </ArchBackdrop>
      )}

      {stage === 4 && (
        <ArchBackdrop>
          {/* 04 Shoe counter: Paired shoes with a collection token */}
          <path d="M76 106C90 106 99 101 105 91L114 96C120 100 124 108 124 116H76V106Z" fill="#E9DFCB" stroke="#163329" strokeWidth="1.7" />
          <path d="M164 106C150 106 141 101 135 91L126 96C120 100 116 108 116 116H164V106Z" fill="#E9DFCB" stroke="#163329" strokeWidth="1.7" />
          <rect x="104" y="55" width="32" height="22" rx="5" fill="#FAF6EE" stroke="#9A7B3E" strokeWidth="1.5" />
          <path d="M112 66H128" stroke="#163329" strokeWidth="1.5" strokeLinecap="round" />
        </ArchBackdrop>
      )}

      {stage === 5 && (
        <ArchBackdrop>
          {/* 05 ITS Scan: Identity card & geometric laser scan line */}
          <rect x="74" y="60" width="92" height="58" rx="8" fill="#FAF6EE" stroke="#163329" strokeWidth="1.8" />
          <rect x="84" y="72" width="22" height="26" rx="3" fill="#E9DFCB" stroke="#9A7B3E" strokeWidth="1.3" />
          <line x1="115" y1="76" x2="154" y2="76" stroke="#163329" strokeWidth="1.8" strokeLinecap="round" />
          <line x1="115" y1="86" x2="148" y2="86" stroke="#3D5248" strokeWidth="1.4" strokeLinecap="round" />
          <line x1="115" y1="96" x2="138" y2="96" stroke="#3D5248" strokeWidth="1.4" strokeLinecap="round" />
          <line x1="66" y1="89" x2="174" y2="89" stroke="#C5A467" strokeWidth="1.8" strokeDasharray="4 3" />
        </ArchBackdrop>
      )}

      {stage === 6 && (
        <ArchBackdrop>
          {/* 06 Medical Checkup: Minimalist clinic emblem + heartbeat pulse line */}
          <rect x="84" y="54" width="72" height="68" rx="14" fill="#FAF6EE" stroke="#163329" strokeWidth="1.8" />
          <path d="M120 70V94M108 82H132" stroke="#9A7B3E" strokeWidth="3.2" strokeLinecap="round" />
          <path d="M94 108H107L113 100L121 114L128 104L133 108H146" stroke="#163329" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
        </ArchBackdrop>
      )}

      {stage === 7 && (
        <ArchBackdrop>
          {/* 07 Collect Vajebaat Stickers: Layered sticker badges with check seal */}
          <rect x="80" y="64" width="54" height="54" rx="10" fill="#E9DFCB" stroke="#9A7B3E" strokeWidth="1.5" />
          <rect x="104" y="54" width="58" height="58" rx="10" fill="#FAF6EE" stroke="#163329" strokeWidth="1.8" />
          <circle cx="133" cy="83" r="15" fill="#163329" fillOpacity="0.08" stroke="#9A7B3E" strokeWidth="1.6" />
          <path d="M126 83L131 88L141 78" stroke="#163329" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        </ArchBackdrop>
      )}

      {stage === 8 && (
        <ArchBackdrop>
          {/* 08 Breakfast and Refreshments: Ceramic cup, saucer & warm steam */}
          <ellipse cx="116" cy="118" rx="44" ry="8" fill="#E9DFCB" stroke="#163329" strokeWidth="1.5" />
          <path d="M88 86H144V104C144 114 132 120 116 120C100 120 88 114 88 104V86Z" fill="#FAF6EE" stroke="#163329" strokeWidth="1.7" />
          <path d="M144 90H154C159 90 162 94 162 99C162 104 159 108 154 108H143" stroke="#163329" strokeWidth="1.6" strokeLinecap="round" />
          <path d="M104 74C104 68 109 66 109 60" stroke="#9A7B3E" strokeWidth="1.5" strokeLinecap="round" />
          <path d="M117 72C117 65 122 63 122 56" stroke="#9A7B3E" strokeWidth="1.5" strokeLinecap="round" />
          <path d="M130 74C130 68 135 66 135 60" stroke="#9A7B3E" strokeWidth="1.5" strokeLinecap="round" />
        </ArchBackdrop>
      )}

      {stage === 9 && (
        <ArchBackdrop>
          {/* 09 Wait for Tashreef Stickers: Seating cushion & rug */}
          <rect x="70" y="96" width="100" height="28" rx="6" fill="#E9DFCB" stroke="#9A7B3E" strokeWidth="1.5" />
          <rect x="88" y="74" width="64" height="26" rx="8" fill="#FAF6EE" stroke="#163329" strokeWidth="1.8" />
          <path d="M98 86H142" stroke="#C5A467" strokeWidth="1.4" strokeLinecap="round" />
          <circle cx="120" cy="54" r="6" fill="#C5A467" fillOpacity="0.3" stroke="#9A7B3E" strokeWidth="1.4" />
        </ArchBackdrop>
      )}

      {stage === 10 && (
        <ArchBackdrop>
          {/* 10 Important Reminder: Submit DD or Cheque & 1449H Takhmeen Card */}
          <rect x="68" y="58" width="104" height="62" rx="8" fill="#FAF6EE" stroke="#163329" strokeWidth="1.9" />
          <rect x="74" y="64" width="92" height="50" rx="5" stroke="#C5A467" strokeWidth="1.1" />
          <line x1="84" y1="78" x2="132" y2="78" stroke="#163329" strokeWidth="1.7" strokeLinecap="round" />
          <line x1="84" y1="90" x2="152" y2="90" stroke="#3D5248" strokeWidth="1.3" strokeLinecap="round" />
          <line x1="84" y1="102" x2="122" y2="102" stroke="#3D5248" strokeWidth="1.3" strokeLinecap="round" />
          <circle cx="148" cy="100" r="10" fill="#C5A467" fillOpacity="0.28" stroke="#9A7B3E" strokeWidth="1.6" />
          <path d="M144 100L147 103L153 97" stroke="#163329" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
        </ArchBackdrop>
      )}

      {stage === 11 && (
        <ArchBackdrop>
          {/* 11 Important Reminder: Collect Tashreef Stickers */}
          <rect x="72" y="64" width="64" height="48" rx="7" fill="#E9DFCB" stroke="#9A7B3E" strokeWidth="1.6" />
          <rect x="98" y="54" width="70" height="52" rx="7" fill="#FAF6EE" stroke="#163329" strokeWidth="1.9" />
          <line x1="108" y1="70" x2="156" y2="70" stroke="#163329" strokeWidth="1.7" strokeLinecap="round" />
          <line x1="108" y1="81" x2="144" y2="81" stroke="#3D5248" strokeWidth="1.4" strokeLinecap="round" />
          <circle cx="152" cy="92" r="9" fill="#C5A467" fillOpacity="0.32" stroke="#9A7B3E" strokeWidth="1.5" />
          <path d="M148 92L151 95L156 89" stroke="#163329" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
        </ArchBackdrop>
      )}

      {stage === 12 && (
        <ArchBackdrop>
          {/* 12 Hawaij Araz: Folded petition envelope with gold seal */}
          <rect x="76" y="64" width="88" height="54" rx="7" fill="#FAF6EE" stroke="#163329" strokeWidth="1.8" />
          <path d="M78 66L120 96L162 66" stroke="#163329" strokeWidth="1.6" strokeLinejoin="round" />
          <circle cx="120" cy="96" r="7" fill="#C5A467" fillOpacity="0.35" stroke="#9A7B3E" strokeWidth="1.5" />
        </ArchBackdrop>
      )}

      {stage === 13 && (
        <ArchBackdrop>
          {/* 13 Wait for Vajebaat Araz: Serene Mawaid hall & subtle timepiece */}
          <rect x="74" y="98" width="92" height="24" rx="6" fill="#E9DFCB" stroke="#163329" strokeWidth="1.5" />
          <circle cx="120" cy="68" r="18" fill="#FAF6EE" stroke="#163329" strokeWidth="1.7" />
          <path d="M120 58V68L127 73" stroke="#9A7B3E" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
        </ArchBackdrop>
      )}

      {stage === 14 && (
        <ArchBackdrop>
          {/* 14 Araz Vajebaat: Serene Mashrabiya arch & warm light */}
          <path d="M88 136V80C88 58 102 44 120 44C138 44 152 58 152 80V136" fill="#163329" fillOpacity="0.06" stroke="#163329" strokeWidth="1.8" />
          <circle cx="120" cy="76" r="14" fill="#C5A467" fillOpacity="0.22" stroke="#9A7B3E" strokeWidth="1.5" />
          <line x1="98" y1="112" x2="142" y2="112" stroke="#9A7B3E" strokeWidth="1.4" strokeLinecap="round" />
          <line x1="104" y1="124" x2="136" y2="124" stroke="#9A7B3E" strokeWidth="1.4" strokeLinecap="round" />
        </ArchBackdrop>
      )}

      {stage === 15 && (
        <ArchBackdrop>
          {/* 15 Namaaz: Masjid dome, crescent finial & prayer arch */}
          <path d="M90 106C90 80 103 66 120 66C137 66 150 80 150 106H90Z" fill="#163329" fillOpacity="0.1" stroke="#163329" strokeWidth="1.8" />
          <line x1="120" y1="52" x2="120" y2="66" stroke="#9A7B3E" strokeWidth="1.6" strokeLinecap="round" />
          <circle cx="120" cy="49" r="3" fill="#C5A467" stroke="#9A7B3E" strokeWidth="1.2" />
          <path d="M104 134V116C104 108 111 102 120 102C129 102 136 108 136 116V134" fill="#FAF6EE" stroke="#163329" strokeWidth="1.6" />
        </ArchBackdrop>
      )}

      {stage === 16 && (
        <ArchBackdrop>
          {/* 16 Niyaaz and Refreshments: Thaal platter & cup */}
          <ellipse cx="114" cy="112" rx="40" ry="9" fill="#E9DFCB" stroke="#163329" strokeWidth="1.7" />
          <path d="M84 108C84 86 97 74 114 74C131 74 144 86 144 108" fill="#FAF6EE" stroke="#9A7B3E" strokeWidth="1.6" />
          <circle cx="114" cy="71" r="3.5" fill="#C5A467" stroke="#9A7B3E" strokeWidth="1.3" />
          <path d="M154 92H172V106C172 111 168 115 163 115C158 115 154 111 154 106V92Z" fill="#FAF6EE" stroke="#163329" strokeWidth="1.5" />
          <line x1="163" y1="80" x2="163" y2="87" stroke="#9A7B3E" strokeWidth="1.4" strokeLinecap="round" />
        </ArchBackdrop>
      )}

      {stage === 17 && (
        <ArchBackdrop>
          {/* 17 Vajebaat Takhmeen: Open ledger book */}
          <path d="M72 62C88 56 106 58 120 66C134 58 152 56 168 62V118C152 112 134 114 120 122C106 114 88 112 72 118V62Z" fill="#FAF6EE" stroke="#163329" strokeWidth="1.8" strokeLinejoin="round" />
          <line x1="120" y1="66" x2="120" y2="122" stroke="#9A7B3E" strokeWidth="1.5" />
          <line x1="84" y1="80" x2="108" y2="80" stroke="#3D5248" strokeWidth="1.4" strokeLinecap="round" />
          <line x1="84" y1="92" x2="108" y2="92" stroke="#3D5248" strokeWidth="1.4" strokeLinecap="round" />
          <line x1="132" y1="80" x2="156" y2="80" stroke="#9A7B3E" strokeWidth="1.5" strokeLinecap="round" />
          <line x1="132" y1="92" x2="152" y2="92" stroke="#3D5248" strokeWidth="1.4" strokeLinecap="round" />
        </ArchBackdrop>
      )}

      {stage === 18 && (
        <ArchBackdrop>
          {/* 18 Al Jamea Tus Saifiyah tour: Campus arch with gate markers */}
          <path d="M72 138V74C72 50 92 36 120 36C148 36 168 50 168 74V138" fill="#163329" fillOpacity="0.06" stroke="#163329" strokeWidth="1.8" />
          <path d="M94 138V87C94 72 105 62 120 62C135 62 146 72 146 87V138" stroke="#9A7B3E" strokeWidth="1.5" />
          <rect x="64" y="100" width="30" height="17" rx="4" fill="#FAF6EE" stroke="#C5A467" strokeWidth="1.4" />
          <text x="79" y="112" fill="#163329" fontSize="9" textAnchor="middle" fontWeight="700">G3</text>
          <rect x="146" y="100" width="30" height="17" rx="4" fill="#FAF6EE" stroke="#C5A467" strokeWidth="1.4" />
          <text x="161" y="112" fill="#163329" fontSize="9" textAnchor="middle" fontWeight="700">G4</text>
        </ArchBackdrop>
      )}

      {stage === 19 && (
        <ArchBackdrop>
          {/* 19 Departure Towards Your Destination: Open arched gateway & departing arrow */}
          <path d="M86 138V76C86 55 101 42 120 42C139 42 154 55 154 76V138" stroke="#163329" strokeWidth="1.8" />
          <path d="M104 138L114 104H126L136 138" fill="#163329" fillOpacity="0.09" stroke="#163329" strokeWidth="1.5" strokeLinejoin="round" />
          <path d="M120 92V68M120 68L113 75M120 68L127 75" stroke="#9A7B3E" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
        </ArchBackdrop>
      )}
    </div>
  );
}
