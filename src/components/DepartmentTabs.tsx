import type { ReactNode } from 'react';
import type { DepartmentData, DepartmentId, Language } from '../types/badapatra';
import { toDevanagariDigits } from '../utils/dateTime';

interface DepartmentTabsProps {
  departments: DepartmentData[];
  activeId: DepartmentId;
  language: Language;
  autoCycleEnabled: boolean;
  cycleKey: number;
  autoCycleSeconds: number;
  onSelect: (id: DepartmentId) => void;
  trailingControls?: ReactNode;
}

export function DepartmentTabs({
  departments,
  activeId,
  language,
  autoCycleEnabled,
  cycleKey,
  autoCycleSeconds,
  onSelect,
  trailingControls,
}: DepartmentTabsProps) {
  return (
    <div className="shrink-0 bg-white border-b border-[#D8DFE7]">
      <div className="mx-auto max-w-[1920px] px-5 [@media(min-height:800px)]:px-7 flex items-end justify-between gap-6">
        <nav
          aria-label={language === 'ne' ? 'अस्पतालका मुख्य विभागहरू' : 'Core Hospital Departments'}
          className="flex items-stretch gap-7 [@media(min-height:800px)]:gap-9 min-w-0"
        >
          {departments.map((dept, index) => {
            const isActive = dept.id === activeId;
            const indexLabel =
              language === 'ne'
                ? toDevanagariDigits(String(index + 1).padStart(2, '0'))
                : String(index + 1).padStart(2, '0');
            const countLabel =
              language === 'ne'
                ? `${toDevanagariDigits(dept.services.length)}`
                : `${dept.services.length}`;

            return (
              <button
                key={dept.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => onSelect(dept.id)}
                className={`group relative flex items-baseline gap-2 py-2.5 [@media(min-height:800px)]:py-3 text-left transition-colors whitespace-nowrap cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[#0C2340] ${
                  isActive
                    ? 'text-[#0C2340]'
                    : 'text-[#64748B] hover:text-[#0C2340]'
                }`}
              >
                <span
                  className={`text-[11px] font-semibold tabular-nums ${
                    isActive ? 'text-[#9E2A2B]' : 'text-[#94A3B8] group-hover:text-[#5C6B7C]'
                  }`}
                  aria-hidden="true"
                >
                  {indexLabel}
                </span>
                <span className="text-[15px] [@media(min-height:800px)]:text-[16.5px] font-bold tracking-[-0.01em]">
                  {language === 'ne' ? dept.title.ne : dept.title.en}
                </span>
                <span className="text-[11px] [@media(min-height:800px)]:text-[12px] font-medium text-[#7C8B9C]">
                  {dept.shortLabel}
                </span>
                <span
                  className={`text-[10.5px] font-semibold tabular-nums ${
                    isActive ? 'text-[#5C6B7C]' : 'text-[#94A3B8]'
                  }`}
                  aria-hidden="true"
                >
                  ({countLabel})
                </span>

                {/* Crisp architectural active underline */}
                {isActive && (
                  <span
                    aria-hidden="true"
                    className="absolute bottom-0 left-0 right-0 h-[3px] bg-[#E2E8F0] overflow-hidden"
                  >
                    {autoCycleEnabled ? (
                      <span
                        key={cycleKey}
                        className="cycle-progress-bar block h-full w-full bg-[#0C2340]"
                        style={{ animationDuration: `${autoCycleSeconds}s` }}
                      />
                    ) : (
                      <span className="block h-full w-full bg-[#0C2340]" />
                    )}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {trailingControls && (
          <div className="pb-2 shrink-0 flex items-center">{trailingControls}</div>
        )}
      </div>
    </div>
  );
}
