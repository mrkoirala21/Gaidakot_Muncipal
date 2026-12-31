import type { DoctorDutyStatus, DoctorOnDutyItem, Language } from '../types/badapatra';

interface DoctorsOnDutyPanelProps {
  doctors: DoctorOnDutyItem[];
  language: Language;
}

const STATUS_META: Record<
  DoctorDutyStatus,
  { dotClass: string; textClass: string; ne: string; en: string }
> = {
  available: {
    dotClass: 'bg-[#1F6F50]',
    textClass: 'text-[#1F6F50]',
    ne: 'उपस्थित',
    en: 'On Duty',
  },
  break: {
    dotClass: 'bg-[#B7791F]',
    textClass: 'text-[#975A16]',
    ne: 'ब्रेक',
    en: 'Break',
  },
  off: {
    dotClass: 'bg-[#94A3B8]',
    textClass: 'text-[#64748B]',
    ne: 'बिदामा',
    en: 'Off Duty',
  },
};

export function DoctorsOnDutyPanel({
  doctors,
  language,
}: DoctorsOnDutyPanelProps) {
  if (!doctors.length) return null;

  return (
    <ol className="flex-1 min-h-0 overflow-hidden divide-y divide-[#E5E9F0] flex flex-col">
      {doctors.map((doc) => {
        const meta = STATUS_META[doc.status] ?? STATUS_META.available;

        return (
          <li
            key={doc.id}
            className="py-1.5 [@media(min-height:800px)]:py-3 shrink-0"
          >
            <div className="flex items-baseline justify-between gap-2 leading-snug">
              <h3 className="text-[12.5px] [@media(min-height:800px)]:text-[14px] font-bold text-[#0F1C2E] truncate">
                {language === 'ne' ? doc.name.ne : doc.name.en}
              </h3>
              <span
                className={`inline-flex items-center gap-1 text-[10.5px] font-semibold whitespace-nowrap shrink-0 ${meta.textClass}`}
              >
                <span
                  className={`h-1.5 w-1.5 rounded-full ${meta.dotClass}`}
                  aria-hidden="true"
                />
                {language === 'ne' ? meta.ne : meta.en}
              </span>
            </div>
            <div className="mt-0.5 flex items-baseline justify-between gap-2 text-[10.5px] [@media(min-height:800px)]:text-[12px] text-[#5C6B7C] leading-snug">
              <span className="truncate">
                {language === 'ne' ? doc.specialty.ne : doc.specialty.en}
              </span>
              <span className="font-semibold text-[#0C2340] tabular-nums whitespace-nowrap shrink-0">
                {language === 'ne' ? doc.room.ne : doc.room.en}
              </span>
            </div>
            <div className="text-[10px] [@media(min-height:800px)]:text-[11px] text-[#7C8B9C] tabular-nums mt-0.5">
              {language === 'ne' ? doc.shift.ne : doc.shift.en}
            </div>
          </li>
        );
      })}
    </ol>
  );
}
