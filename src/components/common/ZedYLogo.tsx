import React from 'react';
// New logo: navy background with silver/white ZY AUTOMOBILES — optimised for dark headers
const LOGO_URL = 'https://miaoda-conversation-file.s3cdn.medo.dev/user-b2kb2e3g5n28/app-bnogel6hitq9/20260515/Untitled design.png';

interface ZedYLogoProps {
  className?: string;
  size?: number;
  /** @deprecated — no longer needed; logo suits the navy header in all states */
  light?: boolean;
}

export default function ZedYLogo({
  className = '',
  size = 36,
}: ZedYLogoProps) {
  // Logo is square (navy bg + silver text). Render at 1:1 to keep the
  // car-silhouette glyph proportional; the container clips excess whitespace.
  return (
    <div className={`flex items-center shrink-0 ${className}`}>
      <img
        src={LOGO_URL}
        alt="ZY Automobiles"
        width={size}
        height={size}
        style={{
          width: size,
          height: size,
          objectFit: 'contain',
          borderRadius: 6,
        }}
        className="select-none transition-all duration-300"
        draggable={false}
      />
      <span
        style={{ fontSize: size * 0.34, letterSpacing: '0.12em' }}
        className="ml-2.5 font-bold tracking-widest text-white uppercase select-none hidden sm:inline"
      >
        ZY <span className="font-light opacity-70">Automobiles</span>
      </span>
    </div>
  );
}
