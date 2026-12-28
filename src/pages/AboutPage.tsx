import { ArrowRight } from 'lucide-react';
import type { RouteKey } from '../../shared/types.ts';
import { ArchitecturalImage } from '../components/ArchitecturalImage.tsx';

export function AboutPage({ onNavigate }: { onNavigate: (route: RouteKey) => void }) {
  return (
    <div className="pt-28 pb-24 bg-[#101010] text-[#F2EBDD]">
      <div className="mx-auto max-w-[1360px] px-6 lg:px-10">
        <div className="max-w-3xl mb-16">
          <p className="text-xs font-medium tracking-[0.22em] text-[#C7A875] mb-4">About OBSIDIAN</p>
          <h1 className="font-display text-[clamp(2.6rem,5vw,4.4rem)] font-medium leading-[1.03]">
            Built for clarity in an adversarial digital world.
          </h1>
          <p className="mt-6 text-[16px] leading-[1.75] text-[#B8B0A3]">
            OBSIDIAN was conceived as an antidote to scattered tutorials, sensationalized aesthetics, and hollow checklists. We teach cybersecurity as an engineering and governance discipline grounded in calm precision.
          </p>
        </div>

        <ArchitecturalImage
          slot="datacenter"
          alt="Underground obsidian data vault architecture"
          className="w-full h-[340px] lg:h-[460px] border border-[#F2EBDD]/10 mb-20"
          overlayClassName="bg-gradient-to-t from-[#101010]/70 via-transparent to-transparent"
        />

        <div className="grid grid-cols-1 md:grid-cols-3 gap-10 pb-20 border-b border-[#F2EBDD]/10">
          {[
            {
              index: '01.',
              title: 'First-Principles Rigor',
              body: 'Tools rotate every year. Operating systems, network packets, identity invariants, and cryptographic boundaries endure across decades.',
            },
            {
              index: '02.',
              title: 'Strict Authorization Ethics',
              body: 'Every practical exercise operates exclusively within owned, isolated, or explicitly authorized lab environments. Real security demands lawful stewardship.',
            },
            {
              index: '03.',
              title: 'Verifiable Assessment',
              body: 'Progress is never self-declared alone. Timed examinations are graded strictly server-side with tamper-resistant verification hashes.',
            },
          ].map((pillar) => (
            <div key={pillar.index}>
              <span className="font-mono text-xs text-[#C7A875]">{pillar.index}</span>
              <h2 className="mt-3 font-display text-2xl font-medium text-[#F2EBDD]">{pillar.title}</h2>
              <p className="mt-3 text-sm leading-relaxed text-[#B8B0A3]">{pillar.body}</p>
            </div>
          ))}
        </div>

        <div className="pt-16 flex flex-col md:flex-row md:items-center justify-between gap-8">
          <div className="max-w-xl">
            <h2 className="font-display text-3xl font-medium">Explore the structured progression</h2>
            <p className="mt-2 text-sm text-[#B8B0A3]">
              Start at the Foundation Track or jump straight into your current technical domain.
            </p>
          </div>
          <div className="flex flex-wrap gap-4">
            <button
              type="button"
              onClick={() => onNavigate('paths')}
              className="btn-champagne inline-flex items-center gap-2 px-6 py-3 text-xs font-semibold tracking-wider cursor-pointer"
            >
              View Learning Paths
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => onNavigate('contact')}
              className="px-6 py-3 text-xs font-semibold tracking-wider border border-[#F2EBDD]/20 hover:border-[#C7A875] transition-colors cursor-pointer"
            >
              Contact Us
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
