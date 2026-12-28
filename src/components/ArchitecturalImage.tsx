import { useState } from 'react';
import { Shield } from 'lucide-react';
import { VISUAL_ASSETS, type VisualSlot } from '../lib/visuals.ts';

interface ArchitecturalImageProps {
  slot: VisualSlot;
  alt: string;
  className?: string;
  overlayClassName?: string;
  eager?: boolean;
}

export function ArchitecturalImage({
  slot,
  alt,
  className = '',
  overlayClassName = '',
  eager = false,
}: ArchitecturalImageProps) {
  const [failed, setFailed] = useState(false);

  return (
    <div className={`relative overflow-hidden bg-[#191817] ${className}`}>
      {!failed ? (
        <img
          src={VISUAL_ASSETS[slot]}
          alt={alt}
          loading={eager ? 'eager' : 'lazy'}
          referrerPolicy="no-referrer"
          onError={() => setFailed(true)}
          className="h-full w-full object-cover transition-transform duration-700 ease-out"
        />
      ) : (
        <div className="h-full w-full flex flex-col items-center justify-center bg-gradient-to-br from-[#292725] via-[#191817] to-[#101010] p-6 text-center">
          <Shield className="h-7 w-7 text-[#C7A875]/70 mb-2" strokeWidth={1.25} />
          <span className="text-xs text-[#B8B0A3]">{alt}</span>
        </div>
      )}
      {overlayClassName ? <div className={`pointer-events-none absolute inset-0 ${overlayClassName}`} /> : null}
    </div>
  );
}
