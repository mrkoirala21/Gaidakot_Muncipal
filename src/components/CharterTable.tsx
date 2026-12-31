import { useEffect, useRef, useState } from 'react';
import { Clock, MapPin, Phone } from 'lucide-react';
import type { DepartmentData, Language } from '../types/badapatra';
import { computeTableScrollOffset } from '../utils/kioskScroll';

interface CharterTableProps {
  department: DepartmentData;
  language: Language;
  autoScrollEnabled: boolean;
  cycleDurationSeconds: number;
}

export function CharterTable({
  department,
  language,
  autoScrollEnabled,
  cycleDurationSeconds,
}: CharterTableProps) {
  const services = department.services;
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const [isOverflowing, setIsOverflowing] = useState(false);
  const [isPausedByHover, setIsPausedByHover] = useState(false);

  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    el.scrollTop = 0;

    const measure = () => {
      setIsOverflowing(el.scrollHeight - el.clientHeight > 6);
    };

    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [department.id, services.length, language]);

  useEffect(() => {
    const el = scrollRef.current;
    if (!el || !autoScrollEnabled || !isOverflowing || isPausedByHover) return;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return;

    const durationMs = Math.max(8000, cycleDurationSeconds * 1000);
    let rafId = 0;
    const startTs = performance.now();

    const tick = (now: number) => {
      const maxScroll = Math.max(0, el.scrollHeight - el.clientHeight);
      if (maxScroll > 6) {
        el.scrollTop = computeTableScrollOffset(now - startTs, durationMs, maxScroll);
      }
      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [department.id, autoScrollEnabled, isOverflowing, isPausedByHover, cycleDurationSeconds]);

  return (
    <section
      className="charter-panel-enter flex-1 min-h-0 flex flex-col bg-white overflow-hidden"
      aria-label={language === 'ne' ? department.title.ne : department.title.en}
      onMouseEnter={() => setIsPausedByHover(true)}
      onMouseLeave={() => setIsPausedByHover(false)}
      onFocus={() => setIsPausedByHover(true)}
      onBlur={() => setIsPausedByHover(false)}
    >
      {/* Editorial Department Masthead Strip */}
      <div className="px-5 [@media(min-height:800px)]:px-7 py-2.5 [@media(min-height:800px)]:py-3 border-b border-[#E3E8EE] shrink-0">
        <div className="flex items-start justify-between gap-6">
          <div className="min-w-0 flex-1">
            <div className="flex items-baseline gap-2.5">
              <h2 className="text-[20px] [@media(min-height:800px)]:text-[23px] font-bold tracking-[-0.015em] text-[#0C2340] whitespace-nowrap">
                {language === 'ne' ? department.title.ne : department.title.en}
              </h2>
              <span className="text-[12.5px] [@media(min-height:800px)]:text-[13.5px] font-medium text-[#64748B] whitespace-nowrap">
                {language === 'ne' ? department.title.en : department.title.ne}
              </span>
              <span className="inline-flex items-center gap-1.5 text-[11.5px] font-semibold text-[#1F6F50] whitespace-nowrap ml-1">
                <span className="h-1.5 w-1.5 rounded-full bg-[#1F6F50]" aria-hidden="true" />
                {language === 'ne' ? department.statusText.ne : department.statusText.en}
              </span>
              {isOverflowing && (
                <span className="text-[11px] font-medium text-[#7C8B9C] whitespace-nowrap ml-1">
                  {language === 'ne' ? '↓ स्वत: स्क्रोल' : '↓ Auto-scroll'}
                </span>
              )}
            </div>
            <p className="mt-0.5 text-[11.5px] [@media(min-height:800px)]:text-[12.5px] text-[#4A5568] leading-snug">
              {language === 'ne' ? department.policyNote.ne : department.policyNote.en}
            </p>
          </div>

          <div className="flex items-center gap-x-4 text-[11.5px] [@media(min-height:800px)]:text-[12.5px] text-[#4A5568] shrink-0 pt-1">
            <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
              <Clock className="h-3.5 w-3.5 text-[#7C8B9C]" aria-hidden="true" />
              {language === 'ne' ? department.hours.ne : department.hours.en}
            </span>
            <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
              <MapPin className="h-3.5 w-3.5 text-[#7C8B9C]" aria-hidden="true" />
              {language === 'ne'
                ? department.locationSummary.ne
                : department.locationSummary.en}
            </span>
            <span className="inline-flex items-center gap-1.5 font-semibold text-[#0C2340] tabular-nums whitespace-nowrap">
              <Phone className="h-3.5 w-3.5 text-[#7C8B9C]" aria-hidden="true" />
              {department.headContact}
            </span>
          </div>
        </div>
      </div>

      {/* Unified Architectural Ledger Table */}
      <div
        ref={scrollRef}
        className="flex-1 min-h-0 overflow-y-auto overflow-x-hidden"
        tabIndex={0}
        aria-label={
          language === 'ne'
            ? `${department.title.ne} सेवा सूची`
            : `${department.title.en} service list`
        }
      >
        <table className="w-full border-collapse text-left">
          <thead className="sticky top-0 z-10 bg-[#0C2340] text-white">
            <tr>
              <th
                scope="col"
                className="py-2.5 pl-5 [@media(min-height:800px)]:pl-7 pr-3 text-[12px] [@media(min-height:800px)]:text-[13px] font-semibold tracking-[0.01em] w-[27%]"
              >
                {language === 'ne' ? 'सेवाको विवरण' : 'Service / Test Name'}
                <span className="block text-[9.5px] font-normal tracking-[0.08em] uppercase text-[#A9B8CA] mt-0.5">
                  {language === 'ne' ? 'Service / Test' : 'सेवाको विवरण'}
                </span>
              </th>
              <th
                scope="col"
                className="py-2.5 px-3 text-[12px] [@media(min-height:800px)]:text-[13px] font-semibold tracking-[0.01em] w-[25%]"
              >
                {language === 'ne' ? 'आवश्यक कागजातहरू' : 'Required Documents'}
                <span className="block text-[9.5px] font-normal tracking-[0.08em] uppercase text-[#A9B8CA] mt-0.5">
                  {language === 'ne' ? 'Documents' : 'कागजातहरू'}
                </span>
              </th>
              <th
                scope="col"
                className="py-2.5 px-3 text-[12px] [@media(min-height:800px)]:text-[13px] font-semibold tracking-[0.01em] w-[16%]"
              >
                {language === 'ne' ? 'लाग्ने समय' : 'Turnaround Time'}
                <span className="block text-[9.5px] font-normal tracking-[0.08em] uppercase text-[#A9B8CA] mt-0.5">
                  {language === 'ne' ? 'Duration' : 'लाग्ने समय'}
                </span>
              </th>
              <th
                scope="col"
                className="py-2.5 px-3 text-[12px] [@media(min-height:800px)]:text-[13px] font-semibold tracking-[0.01em] w-[15%]"
              >
                {language === 'ne' ? 'कोठा / स्थान' : 'Room / Location'}
                <span className="block text-[9.5px] font-normal tracking-[0.08em] uppercase text-[#A9B8CA] mt-0.5">
                  {language === 'ne' ? 'Location' : 'कोठा / स्थान'}
                </span>
              </th>
              <th
                scope="col"
                className="py-2.5 pl-3 pr-5 [@media(min-height:800px)]:pr-7 text-[12px] [@media(min-height:800px)]:text-[13px] font-semibold tracking-[0.01em] w-[17%]"
              >
                {language === 'ne' ? 'जिम्मेवार शाखा' : 'Responsible Unit'}
                <span className="block text-[9.5px] font-normal tracking-[0.08em] uppercase text-[#A9B8CA] mt-0.5">
                  {language === 'ne' ? 'Unit & Contact' : 'शाखा / सम्पर्क'}
                </span>
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E5E9F0]">
            {services.map((s, idx) => {
              const rowBg = idx % 2 === 1 ? 'bg-[#FAFBFD]' : 'bg-white';

              return (
                <tr
                  key={`${department.id}-${s.id}`}
                  className={`${rowBg} hover:bg-[#F3F6FA] transition-colors align-top`}
                >
                  <td className="py-2.5 [@media(min-height:800px)]:py-3.5 pl-5 [@media(min-height:800px)]:pl-7 pr-3">
                    <div className="flex flex-col gap-0.5">
                      <span className="text-[13.5px] [@media(min-height:800px)]:text-[15.5px] font-bold text-[#0F1C2E] leading-snug">
                        {language === 'ne' ? s.name.ne : s.name.en}
                      </span>
                      <span className="text-[11px] [@media(min-height:800px)]:text-[12px] text-[#6B7A8D]">
                        {language === 'ne' ? s.name.en : s.name.ne}
                      </span>
                    </div>
                  </td>

                  <td className="py-2.5 [@media(min-height:800px)]:py-3.5 px-3 text-[12px] [@media(min-height:800px)]:text-[13.5px] text-[#3B4856] leading-relaxed">
                    {language === 'ne' ? s.documents.ne : s.documents.en}
                  </td>

                  <td className="py-2.5 [@media(min-height:800px)]:py-3.5 px-3 text-[12.5px] [@media(min-height:800px)]:text-[14px] font-semibold text-[#0F1C2E] tabular-nums leading-snug">
                    {language === 'ne' ? s.turnaroundTime.ne : s.turnaroundTime.en}
                  </td>

                  <td className="py-2.5 [@media(min-height:800px)]:py-3.5 px-3">
                    <span className="text-[12.5px] [@media(min-height:800px)]:text-[14px] font-bold text-[#0C2340] tabular-nums leading-snug">
                      {language === 'ne' ? s.room.ne : s.room.en}
                    </span>
                  </td>

                  <td className="py-2.5 [@media(min-height:800px)]:py-3.5 pl-3 pr-5 [@media(min-height:800px)]:pr-7">
                    <div className="text-[11.5px] [@media(min-height:800px)]:text-[13px] text-[#3B4856] leading-snug">
                      {language === 'ne'
                        ? s.responsibleUnit.ne
                        : s.responsibleUnit.en}
                    </div>
                    <a
                      href={`tel:${s.contact}`}
                      className="mt-0.5 inline-block text-[11.5px] [@media(min-height:800px)]:text-[12.5px] font-semibold text-[#0C2340] hover:underline tabular-nums"
                    >
                      {s.contact}
                    </a>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
}
