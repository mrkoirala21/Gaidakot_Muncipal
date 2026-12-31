import { Ambulance, Phone, PhoneCall, Pill, Siren } from 'lucide-react';
import type { CriticalServiceItem, Language } from '../types/badapatra';

interface CriticalServicesPanelProps {
  items: CriticalServiceItem[];
  language: Language;
  onOpenEmergencyGuide: () => void;
}

const KIND_META: Record<
  CriticalServiceItem['kind'],
  { icon: typeof Siren; iconColor: string; phoneColor: string }
> = {
  emergency: {
    icon: Siren,
    iconColor: 'text-[#9E2A2B]',
    phoneColor: 'text-[#9E2A2B]',
  },
  ambulance: {
    icon: Ambulance,
    iconColor: 'text-[#0C2340]',
    phoneColor: 'text-[#0C2340]',
  },
  pharmacy: {
    icon: Pill,
    iconColor: 'text-[#1F6F50]',
    phoneColor: 'text-[#1F6F50]',
  },
};

export function CriticalServicesPanel({
  items,
  language,
  onOpenEmergencyGuide,
}: CriticalServicesPanelProps) {
  if (!items.length) return null;

  return (
    <section
      aria-label={
        language === 'ne' ? '२४ घण्टा आकस्मिक तथा अत्यावश्यक सेवा' : '24/7 Critical Services'
      }
      className="shrink-0 px-5 [@media(min-height:800px)]:px-6 pt-3 [@media(min-height:800px)]:pt-4 pb-2 [@media(min-height:800px)]:pb-3"
    >
      <div className="flex items-center justify-between gap-2 pb-2 border-b border-[#D8DFE7]">
        <h2 className="text-[11px] font-bold uppercase tracking-[0.08em] text-[#9E2A2B] whitespace-nowrap flex items-center gap-1.5">
          <span className="h-1.5 w-1.5 rounded-full bg-[#1F6F50]" aria-hidden="true" />
          <span>
            {language === 'ne' ? '२४ सै घण्टा अत्यावश्यक सेवा' : '24/7 Critical Services'}
          </span>
        </h2>
        <button
          type="button"
          onClick={onOpenEmergencyGuide}
          className="inline-flex items-center gap-1 rounded-[2px] border border-[#9E2A2B]/40 bg-white px-1.5 py-[2px] text-[10px] font-bold text-[#9E2A2B] hover:bg-[#9E2A2B] hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          aria-label={
            language === 'ne'
              ? 'आकस्मिक द्रुत डायल र एम्बुलेन्स निर्देशिका खोल्नुहोस्'
              : 'Open emergency quick-dial and ambulance guide'
          }
        >
          <PhoneCall className="h-2.5 w-2.5 shrink-0" aria-hidden="true" />
          <span>{language === 'ne' ? 'निर्देशिका' : 'Quick-Dial'}</span>
        </button>
      </div>

      <div className="divide-y divide-[#E5E9F0]">
        {items.map((item) => {
          const meta = KIND_META[item.kind] ?? KIND_META.emergency;
          const Icon = meta.icon;
          const phoneDisplay = language === 'ne' ? item.phoneNe : item.phone;
          const dialNumber = item.phone.split('/')[0].trim();

          return (
            <div
              key={item.id}
              className="py-2 [@media(min-height:800px)]:py-2.5 flex items-start gap-2.5"
            >
              <Icon
                className={`h-4 w-4 mt-0.5 shrink-0 ${meta.iconColor}`}
                aria-hidden="true"
              />
              <div className="min-w-0 flex-1 leading-tight">
                <div className="flex items-baseline justify-between gap-2">
                  <button
                    type="button"
                    onClick={onOpenEmergencyGuide}
                    className="text-left text-[13px] [@media(min-height:800px)]:text-[14px] font-bold text-[#0F1C2E] hover:text-[#9E2A2B] transition-colors truncate cursor-pointer"
                  >
                    {language === 'ne' ? item.title.ne : item.title.en}
                  </button>
                  <span className="text-[10.5px] font-medium text-[#5C6B7C] shrink-0 whitespace-nowrap">
                    {language === 'ne' ? item.hours.ne : item.hours.en}
                  </span>
                </div>
                <div className="mt-1 flex items-center justify-between gap-2 text-[11px] [@media(min-height:800px)]:text-[12px]">
                  <span className="text-[#5C6B7C] truncate">
                    {language === 'ne' ? item.location.ne : item.location.en}
                  </span>
                  <a
                    href={`tel:${dialNumber}`}
                    className={`inline-flex items-center gap-1 font-bold tabular-nums shrink-0 hover:underline ${meta.phoneColor}`}
                  >
                    <Phone className="h-3 w-3 shrink-0" aria-hidden="true" />
                    <span>{phoneDisplay}</span>
                  </a>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}

