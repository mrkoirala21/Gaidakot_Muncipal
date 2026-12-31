import { useEffect, useState } from 'react';
import { PhoneCall, Globe } from 'lucide-react';
import type { CalendarType, HospitalInfo, Language } from '../types/badapatra';
import {
  formatCharterDate,
  formatNepalClock,
  getNepalTimeParts,
} from '../utils/dateTime';
import { HospitalEmblem } from './HospitalEmblem';

interface HeaderBarProps {
  hospital: HospitalInfo;
  language: Language;
  calendar: CalendarType;
  onToggleLanguage: () => void;
  onToggleCalendar: () => void;
}

export function HeaderBar({
  hospital,
  language,
  calendar,
  onToggleLanguage,
  onToggleCalendar,
}: HeaderBarProps) {
  const [now, setNow] = useState<Date>(() => new Date());

  useEffect(() => {
    const timer = window.setInterval(() => {
      setNow(new Date());
    }, 1000);
    return () => window.clearInterval(timer);
  }, []);

  const timeParts = getNepalTimeParts(now);
  const formattedClock = formatNepalClock(timeParts, language);
  const formattedDate = formatCharterDate(timeParts, calendar, language);
  const emergencyNumber =
    language === 'ne' ? hospital.emergencyPhoneNe : hospital.emergencyPhone;

  return (
    <header className="shrink-0 z-30 bg-white border-b border-[#D8DFE7]">
      {/* Fine official Nepal civic accent rule */}
      <div className="flex h-[3px] w-full" aria-hidden="true">
        <div className="w-[18%] bg-[#9E2A2B]" />
        <div className="flex-1 bg-[#0C2340]" />
      </div>

      <div className="mx-auto max-w-[1920px] px-5 [@media(min-height:800px)]:px-7 py-2.5 [@media(min-height:800px)]:py-3">
        <div className="flex items-center justify-between gap-5">
          {/* Left: Emblem + Hospital Masthead */}
          <div className="flex items-center gap-3.5 min-w-0">
            <HospitalEmblem className="h-11 w-auto [@media(min-height:800px)]:h-[52px] shrink-0" />
            <div className="min-w-0 leading-tight">
              <h1 className="text-[19px] [@media(min-height:800px)]:text-[22px] font-bold tracking-[-0.01em] text-[#0C2340] truncate">
                {language === 'ne' ? hospital.name.ne : hospital.name.en}
              </h1>
              <p className="mt-0.5 text-[11.5px] [@media(min-height:800px)]:text-[12.5px] font-medium text-[#5C6B7C] truncate">
                {language === 'ne'
                  ? hospital.municipality.ne
                  : hospital.municipality.en}
              </p>
            </div>
          </div>

          {/* Center: Unboxed Architectural Charter Title separated by hairlines */}
          <div className="hidden xl:flex items-center gap-5 shrink-0">
            <span className="h-8 w-px bg-[#D8DFE7]" aria-hidden="true" />
            <div className="text-center leading-tight px-2">
              <div className="text-[17px] [@media(min-height:800px)]:text-[19px] font-bold tracking-[-0.01em] text-[#0C2340] whitespace-nowrap">
                {language === 'ne'
                  ? hospital.charterTitle.ne
                  : hospital.charterTitle.en}
              </div>
              <div className="mt-0.5 text-[10.5px] font-semibold uppercase tracking-[0.14em] text-[#5C6B7C] whitespace-nowrap">
                {language === 'ne'
                  ? hospital.charterTitle.en
                  : hospital.charterTitle.ne}
              </div>
            </div>
            <span className="h-8 w-px bg-[#D8DFE7]" aria-hidden="true" />
          </div>

          {/* Right: Quiet Typographic Clock, Refined Emergency Block, Hairline Language Switch */}
          <div className="flex items-center gap-4 shrink-0">
            {/* Unboxed Compact Clock + BS/AD Toggle */}
            <div className="flex items-center gap-2.5 text-right">
              <div className="leading-tight">
                <div
                  className="text-[13px] [@media(min-height:800px)]:text-[14.5px] font-bold text-[#0F1C2E] tabular-nums whitespace-nowrap"
                  aria-label={language === 'ne' ? 'नेपाल समय' : 'Nepal Standard Time'}
                >
                  {formattedClock}{' '}
                  <span className="text-[9.5px] font-semibold tracking-[0.06em] text-[#5C6B7C]">
                    NST
                  </span>
                </div>
                <div className="mt-0.5 flex items-center justify-end gap-1.5 text-[10.5px] font-medium text-[#5C6B7C] tabular-nums whitespace-nowrap">
                  <span>{formattedDate}</span>
                  <button
                    type="button"
                    onClick={onToggleCalendar}
                    title={
                      calendar === 'bs'
                        ? 'Switch date display to AD'
                        : 'मिति बि.सं. मा हेर्नुहोस्'
                    }
                    aria-label={
                      calendar === 'bs'
                        ? 'Toggle calendar format from BS to AD'
                        : 'Toggle calendar format from AD to BS'
                    }
                    className="border border-[#CBD4DF] bg-[#F7F9FB] px-1.5 py-[1px] text-[9.5px] font-bold text-[#0C2340] hover:bg-[#EDF2F7] transition-colors cursor-pointer rounded-[2px]"
                  >
                    {calendar === 'bs' ? 'बि.सं.' : 'AD'}
                  </button>
                </div>
              </div>
            </div>

            <span className="h-7 w-px bg-[#D8DFE7]" aria-hidden="true" />

            {/* Restrained Matte Crimson Emergency Block */}
            <a
              href={`tel:${hospital.emergencyPhone.split('/')[0].trim()}`}
              className="inline-flex items-center gap-2 bg-[#9E2A2B] px-3 py-1.5 [@media(min-height:800px)]:px-3.5 [@media(min-height:800px)]:py-2 text-white hover:bg-[#842223] transition-colors whitespace-nowrap shrink-0 rounded-[3px]"
              aria-label={
                language === 'ne'
                  ? `आकस्मिक सेवा सम्पर्क ${hospital.emergencyPhone}`
                  : `Emergency Hotline ${hospital.emergencyPhone}`
              }
            >
              <PhoneCall className="h-3.5 w-3.5 shrink-0 opacity-90" aria-hidden="true" />
              <div className="flex flex-col leading-none">
                <span className="text-[9px] font-semibold uppercase tracking-[0.06em] text-red-100">
                  {language === 'ne' ? 'आकस्मिक · २४ घण्टा' : 'Emergency · 24/7'}
                </span>
                <span className="text-[12.5px] [@media(min-height:800px)]:text-[13.5px] font-bold tabular-nums mt-0.5">
                  {emergencyNumber}
                </span>
              </div>
            </a>

            {/* Hairline Language Switch */}
            <button
              type="button"
              onClick={onToggleLanguage}
              aria-label={language === 'ne' ? 'Switch language to English' : 'भाषा नेपालीमा परिवर्तन गर्नुहोस्'}
              className="inline-flex items-center gap-1.5 border border-[#CBD4DF] bg-white px-2.5 py-1.5 text-xs font-semibold text-[#0C2340] hover:bg-[#F3F5F7] transition-colors whitespace-nowrap shrink-0 cursor-pointer rounded-[3px]"
            >
              <Globe className="h-3.5 w-3.5 text-[#5C6B7C]" aria-hidden="true" />
              <span>{language === 'ne' ? 'English' : 'नेपाली'}</span>
            </button>
          </div>
        </div>
      </div>
    </header>
  );
}
