import type { InsuranceStepItem, Language } from '../types/badapatra';
import { toDevanagariDigits } from '../utils/dateTime';

interface InsuranceGuidePanelProps {
  steps: InsuranceStepItem[];
  language: Language;
  embedded?: boolean;
}

export function InsuranceGuidePanel({
  steps,
  language,
  embedded = false,
}: InsuranceGuidePanelProps) {
  if (!steps.length) return null;

  const list = (
    <ol className="flex-1 min-h-0 overflow-hidden divide-y divide-[#E5E9F0] flex flex-col">
      {steps.map((item) => {
        const stepLabel =
          language === 'ne'
            ? toDevanagariDigits(String(item.step).padStart(2, '0'))
            : String(item.step).padStart(2, '0');

        return (
          <li
            key={item.id}
            className="flex items-start gap-3 py-1.5 [@media(min-height:800px)]:py-3.5 shrink-0"
          >
            <span
              aria-hidden="true"
              className="text-[15px] [@media(min-height:800px)]:text-[18px] font-bold leading-none text-[#C9A24B] tabular-nums pt-0.5 shrink-0"
            >
              {stepLabel}
            </span>
            <div className="min-w-0 leading-tight">
              <h3 className="text-[12px] [@media(min-height:800px)]:text-[13.5px] font-bold text-[#0F1C2E] leading-snug">
                {language === 'ne' ? item.title.ne : item.title.en}
              </h3>
              <p className="mt-0.5 text-[10.5px] [@media(min-height:800px)]:text-[12px] text-[#5C6B7C] leading-snug line-clamp-2">
                {language === 'ne' ? item.description.ne : item.description.en}
              </p>
            </div>
          </li>
        );
      })}
    </ol>
  );

  if (embedded) return list;

  return (
    <section
      aria-label={
        language === 'ne'
          ? 'स्वास्थ्य बिमा तथा निःशुल्क सेवा प्रक्रिया'
          : 'Health Insurance and Free Service Steps'
      }
      className="flex-1 min-h-0 flex flex-col px-5 [@media(min-height:800px)]:px-6 pt-2.5 [@media(min-height:800px)]:pt-3 pb-3 [@media(min-height:800px)]:pb-4 border-t border-[#D8DFE7]"
    >
      <div className="pb-2 border-b border-[#E5E9F0] shrink-0">
        <h2 className="text-[11px] font-bold uppercase tracking-[0.1em] text-[#0C2340] truncate">
          {language === 'ne'
            ? 'स्वास्थ्य बिमा तथा निःशुल्क सेवा प्रक्रिया'
            : 'Insurance & Free Service Guide'}
        </h2>
      </div>
      {list}
    </section>
  );
}

