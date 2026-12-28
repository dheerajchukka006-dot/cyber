import { useState } from 'react';
import { Printer } from 'lucide-react';
import type { CertificateRecord } from '../hooks/useUserData.ts';
import type { RouteKey } from '../../shared/types.ts';
import { useAuth } from '../contexts/AuthContext.tsx';
import { ArchitecturalImage } from '../components/ArchitecturalImage.tsx';

interface CertificationsPageProps {
  onNavigate: (route: RouteKey) => void;
  certificates: CertificateRecord[];
}

export function CertificationsPage({ onNavigate, certificates }: CertificationsPageProps) {
  const { user } = useAuth();
  const [selectedCert, setSelectedCert] = useState<CertificateRecord | null>(null);
  const [verifyInput, setVerifyInput] = useState('');
  const [verifyState, setVerifyState] = useState<string | null>(null);

  const handleVerifyLocal = async (e: React.FormEvent) => {
    e.preventDefault();
    setVerifyState(null);
    const code = verifyInput.trim().toUpperCase();
    const match = certificates.find((c) => c.certificateCode === code);
    if (!match || !match.issuedAtIso) {
      setVerifyState('No matching certificate found in your signed-in record. Verify the code and ensure you are signed into the issuing account.');
      return;
    }
    try {
      const res = await fetch('/api/certificates/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          certificateCode: match.certificateCode,
          userId: match.userId,
          examId: match.examId,
          percentage: match.percentage,
          submittedAt: match.issuedAtIso,
          verificationHash: match.verificationHash,
        }),
      });
      const data = await res.json();
      setVerifyState(
        data.valid
          ? `Cryptographic signature confirmed for ${match.certificateCode} (${match.recipientName}).`
          : 'Verification hash was issued under a prior server session key.',
      );
    } catch {
      setVerifyState('Unable to complete verification right now.');
    }
  };

  return (
    <div className="pt-28 pb-24 bg-[#101010] text-[#F2EBDD]">
      <div className="mx-auto max-w-[1360px] px-6 lg:px-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 mb-14 items-center">
          <div className="lg:col-span-8">
            <p className="text-xs font-medium tracking-[0.22em] text-[#C7A875] mb-4">Credentials & Verification</p>
            <h1 className="font-display text-[clamp(2.5rem,5vw,4.2rem)] font-medium leading-[1.04]">
              Earned OBSIDIAN certifications.
            </h1>
            <p className="mt-4 text-[15px] text-[#B8B0A3] max-w-xl">
              Every passing examination generates a unique certificate record linked to a server-signed verification digest.
            </p>
          </div>
          <div className="lg:col-span-4 flex lg:justify-end">
            <ArchitecturalImage
              slot="emblem"
              alt="Obsidian stone certification seal"
              className="w-48 h-48 border border-[#C7A875]/30"
            />
          </div>
        </div>

        {selectedCert ? (
          <div className="mb-12 border border-[#C7A875] bg-[#191817] p-10 lg:p-14 text-center">
            <p className="text-xs tracking-[0.26em] text-[#C7A875] mb-4">OBSIDIAN Digital Intelligence Institute</p>
            <h2 className="font-display text-4xl lg:text-5xl font-medium text-[#F2EBDD]">
              Certificate of Proficiency
            </h2>
            <p className="mt-6 text-sm text-[#B8B0A3]">This certifies that</p>
            <p className="mt-2 font-display text-3xl text-[#C7A875]">{selectedCert.recipientName}</p>
            <p className="mt-4 text-sm text-[#B8B0A3]">successfully passed the proctored examination</p>
            <p className="mt-2 font-display text-2xl text-[#F2EBDD]">{selectedCert.examTitle}</p>
            <p className="mt-6 font-mono text-xs text-[#B8B0A3] tabular-nums">
              Score: {selectedCert.percentage}% · Code: {selectedCert.certificateCode}
            </p>
            <div className="no-print mt-8 flex justify-center gap-4">
              <button
                type="button"
                onClick={() => window.print()}
                className="btn-champagne inline-flex items-center gap-2 px-5 py-2.5 text-xs font-semibold cursor-pointer"
              >
                <Printer className="h-3.5 w-3.5" />
                Print Certificate
              </button>
              <button
                type="button"
                onClick={() => setSelectedCert(null)}
                className="px-5 py-2.5 text-xs border border-[#F2EBDD]/20 cursor-pointer"
              >
                Close View
              </button>
            </div>
          </div>
        ) : null}

        {user ? (
          certificates.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-14">
              {certificates.map((cert) => (
                <article key={cert.id} className="surface-panel p-7">
                  <p className="font-mono text-xs text-[#C7A875] mb-2">{cert.certificateCode}</p>
                  <h3 className="font-display text-2xl text-[#F2EBDD]">{cert.examTitle}</h3>
                  <p className="mt-2 text-xs text-[#B8B0A3] tabular-nums">
                    Issued to {cert.recipientName} · {cert.percentage}%
                    {cert.issuedAtIso ? ` · ${new Date(cert.issuedAtIso).toLocaleDateString()}` : ''}
                  </p>
                  <button
                    type="button"
                    onClick={() => setSelectedCert(cert)}
                    className="mt-6 text-xs font-semibold text-[#C7A875] hover:text-[#F2EBDD] cursor-pointer"
                  >
                    Open Printable Certificate
                  </button>
                </article>
              ))}
            </div>
          ) : (
            <div className="surface-panel p-10 mb-14">
              <h2 className="font-display text-2xl mb-2">No certificates issued yet</h2>
              <p className="text-sm text-[#B8B0A3] mb-6">
                Pass any examination inside the Examination Centre to earn your first verifiable OBSIDIAN certificate.
              </p>
              <button
                type="button"
                onClick={() => onNavigate('exams')}
                className="btn-champagne px-6 py-2.5 text-xs font-semibold cursor-pointer"
              >
                Visit Examination Centre
              </button>
            </div>
          )
        ) : (
          <div className="surface-panel p-10 mb-14">
            <p className="text-sm text-[#B8B0A3] mb-5">
              Sign in to view certificates earned under your OBSIDIAN account.
            </p>
            <button
              type="button"
              onClick={() => onNavigate('auth')}
              className="btn-champagne px-6 py-2.5 text-xs font-semibold cursor-pointer"
            >
              Sign In
            </button>
          </div>
        )}

        <section className="no-print surface-panel p-8 max-w-2xl">
          <h2 className="font-display text-2xl mb-2">Verify Certificate Integrity</h2>
          <p className="text-sm text-[#B8B0A3] mb-5">
            Enter a certificate code associated with your account to confirm its server-issued signature.
          </p>
          <form onSubmit={(e) => void handleVerifyLocal(e)} className="flex flex-col sm:flex-row gap-3">
            <input
              type="text"
              value={verifyInput}
              onChange={(e) => setVerifyInput(e.target.value)}
              placeholder="e.g. OBS-FOUN-1A2B3C4D"
              className="flex-1 bg-[#101010] border border-[#F2EBDD]/15 px-4 py-2.5 text-sm font-mono text-[#F2EBDD] focus:border-[#C7A875] focus:outline-none"
            />
            <button type="submit" className="btn-champagne px-6 py-2.5 text-xs font-semibold cursor-pointer">
              Verify
            </button>
          </form>
          {verifyState ? <p className="mt-4 text-xs text-[#C7A875]">{verifyState}</p> : null}
        </section>
      </div>
    </div>
  );
}
