import { ArrowRight, ExternalLink } from 'lucide-react';
import { CAREER_PATHWAYS, RESOURCES } from '../../shared/curriculum.ts';
import type { RouteKey } from '../../shared/types.ts';

export function CareersPage({ onNavigate }: { onNavigate: (route: RouteKey) => void }) {
  return (
    <div className="pt-28 pb-24 bg-[#101010] text-[#F2EBDD]">
      <div className="mx-auto max-w-[1360px] px-6 lg:px-10">
        <div className="max-w-3xl mb-14">
          <p className="text-xs font-medium tracking-[0.22em] text-[#C7A875] mb-4">Career Pathways</p>
          <h1 className="font-display text-[clamp(2.5rem,5vw,4.2rem)] font-medium leading-[1.04]">
            Structured roles across modern security teams.
          </h1>
          <p className="mt-4 text-[15px] text-[#B8B0A3]">
            Align your coursework, practice labs, and industry certifications to target disciplines.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {CAREER_PATHWAYS.map((career) => (
            <article key={career.id} className="surface-panel p-7 flex flex-col justify-between">
              <div>
                <p className="text-xs text-[#C7A875] capitalize mb-2">{career.tier} Entry</p>
                <h2 className="font-display text-2xl font-medium text-[#F2EBDD] mb-3">{career.title}</h2>
                <p className="text-sm text-[#B8B0A3] leading-relaxed mb-5">{career.summary}</p>
                <p className="text-xs text-[#F2EBDD] font-medium mb-1.5">Key Responsibilities</p>
                <ul className="space-y-1 text-xs text-[#B8B0A3] mb-5">
                  {career.responsibilities.map((r) => (
                    <li key={r}>{r}</li>
                  ))}
                </ul>
              </div>
              <div className="pt-4 border-t border-[#F2EBDD]/8 flex items-center justify-between gap-3 text-xs">
                <span className="text-[#80664A] truncate">{career.certifications.join(' · ')}</span>
                <button
                  type="button"
                  onClick={() => onNavigate('paths')}
                  className="inline-flex items-center gap-1 text-[#C7A875] hover:text-[#F2EBDD] shrink-0 cursor-pointer"
                >
                  Track
                  <ArrowRight className="h-3 w-3" />
                </button>
              </div>
            </article>
          ))}
        </div>
      </div>
    </div>
  );
}

export function ResourcesPage() {
  return (
    <div className="pt-28 pb-24 bg-[#101010] text-[#F2EBDD]">
      <div className="mx-auto max-w-[1360px] px-6 lg:px-10">
        <div className="max-w-3xl mb-14">
          <p className="text-xs font-medium tracking-[0.22em] text-[#C7A875] mb-4">Reference Library</p>
          <h1 className="font-display text-[clamp(2.5rem,5vw,4.2rem)] font-medium leading-[1.04]">
            Authoritative standards & frameworks.
          </h1>
          <p className="mt-4 text-[15px] text-[#B8B0A3]">
            Primary open specifications and institutional guides referenced throughout the OBSIDIAN curriculum.
          </p>
        </div>

        <div className="divide-y divide-[#F2EBDD]/10 border-t border-b border-[#F2EBDD]/10">
          {RESOURCES.map((res) => (
            <div key={res.id} className="py-7 grid grid-cols-1 md:grid-cols-12 gap-4 items-center">
              <div className="md:col-span-3 text-xs text-[#C7A875]">
                {res.organization}
                <span className="block text-[#B8B0A3] mt-0.5">{res.category}</span>
              </div>
              <div className="md:col-span-7">
                <h2 className="font-display text-2xl font-medium text-[#F2EBDD]">{res.title}</h2>
                <p className="mt-1.5 text-sm text-[#B8B0A3]">{res.summary}</p>
              </div>
              <div className="md:col-span-2 md:text-right">
                <a
                  href={res.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#C7A875] hover:text-[#F2EBDD]"
                >
                  Open
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
