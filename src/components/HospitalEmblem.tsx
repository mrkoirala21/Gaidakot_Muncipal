import { useState } from 'react';

interface HospitalEmblemProps {
  className?: string;
}

const HOSPITAL_LOGO_SRC = '/assets/aistudio/image_c0abf458.png';

export function HospitalEmblem({ className = 'h-12 w-auto' }: HospitalEmblemProps) {
  const [failed, setFailed] = useState(false);

  if (failed) {
    return (
      <svg
        viewBox="0 0 64 64"
        className={className}
        role="img"
        aria-label="Gaidakot Basic Hospital Emblem"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <circle cx="32" cy="32" r="30" fill="#0C2340" />
        <circle cx="32" cy="32" r="27" stroke="#C9A24B" strokeWidth="1.25" strokeOpacity="0.65" />
        <rect x="27.5" y="16" width="9" height="32" rx="1.5" fill="#FFFFFF" />
        <rect x="16" y="27.5" width="32" height="9" rx="1.5" fill="#FFFFFF" />
        <circle cx="32" cy="32" r="3.8" fill="#9E2A2B" />
      </svg>
    );
  }

  return (
    <img
      src={HOSPITAL_LOGO_SRC}
      alt="गैँडाकोट आधारभूत अस्पतालको आधिकारिक निशान छाप (Emblem of Nepal)"
      className={`${className} object-contain select-none`}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
    />
  );
}

