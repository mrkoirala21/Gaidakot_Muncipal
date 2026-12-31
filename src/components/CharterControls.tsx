import {
  Play,
  Pause,
  Maximize2,
  Minimize2,
  ChevronLeft,
  ChevronRight,
  Languages,
} from 'lucide-react';
import type { Language } from '../types/badapatra';
import { toDevanagariDigits } from '../utils/dateTime';

interface CharterControlsProps {
  language: Language;
  autoCycleEnabled: boolean;
  autoLangEnabled: boolean;
  secondsRemaining: number;
  onToggleAutoCycle: () => void;
  onToggleAutoLang: () => void;
  onStepDepartment: (direction: 1 | -1) => void;
  isFullscreen: boolean;
  onToggleFullscreen: () => void;
}

export function CharterControls({
  language,
  autoCycleEnabled,
  autoLangEnabled,
  secondsRemaining,
  onToggleAutoCycle,
  onToggleAutoLang,
  onStepDepartment,
  isFullscreen,
  onToggleFullscreen,
}: CharterControlsProps) {
  const countdownText =
    language === 'ne'
      ? `${toDevanagariDigits(secondsRemaining)}s`
      : `${secondsRemaining}s`;

  return (
    <div className="flex items-center gap-1.5">
      {/* Prev / Next step arrows */}
      <div className="inline-flex items-center border border-[#D8DFE7] bg-[#FAFBFD] rounded-[3px] overflow-hidden">
        <button
          type="button"
          onClick={() => onStepDepartment(-1)}
          aria-label={language === 'ne' ? 'अघिल्लो विभाग' : 'Previous department'}
          className="px-2 py-1 text-[#475569] hover:bg-[#EDF2F7] hover:text-[#0C2340] transition-colors cursor-pointer"
        >
          <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
        <span className="h-4 w-px bg-[#D8DFE7]" aria-hidden="true" />
        <button
          type="button"
          onClick={() => onStepDepartment(1)}
          aria-label={language === 'ne' ? 'अर्को विभाग' : 'Next department'}
          className="px-2 py-1 text-[#475569] hover:bg-[#EDF2F7] hover:text-[#0C2340] transition-colors cursor-pointer"
        >
          <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      </div>

      {/* Auto-Alternate Nepali/English Toggle */}
      <button
        type="button"
        onClick={onToggleAutoLang}
        aria-pressed={autoLangEnabled}
        title={
          language === 'ne'
            ? 'प्रत्येक चक्रपछि भाषा स्वतः नेपाली/अंग्रेजी परिवर्तन गर्नुहोस्'
            : 'Auto-alternate Nepali and English after each full cycle'
        }
        className={`inline-flex items-center gap-1 border px-2 py-1 text-[11px] font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer rounded-[3px] ${
          autoLangEnabled
            ? 'border-[#0C2340]/40 bg-[#EFF3F8] text-[#0C2340]'
            : 'border-[#D8DFE7] bg-[#FAFBFD] text-[#64748B] hover:border-[#0C2340]/40 hover:text-[#0C2340]'
        }`}
      >
        <Languages className="h-3 w-3 shrink-0" aria-hidden="true" />
        <span>ने⇄EN</span>
      </button>

      {/* Restrained Kiosk Cycle Toggle */}
      <button
        type="button"
        onClick={onToggleAutoCycle}
        aria-pressed={autoCycleEnabled}
        className={`inline-flex items-center gap-1.5 border px-2.5 py-1 text-[11.5px] font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer rounded-[3px] ${
          autoCycleEnabled
            ? 'border-[#0C2340] bg-[#0C2340] text-white hover:bg-[#14345C]'
            : 'border-[#D8DFE7] bg-[#FAFBFD] text-[#334155] hover:border-[#0C2340]/50 hover:text-[#0C2340]'
        }`}
      >
        {autoCycleEnabled ? (
          <Pause className="h-3 w-3 shrink-0" aria-hidden="true" />
        ) : (
          <Play className="h-3 w-3 shrink-0" aria-hidden="true" />
        )}
        <span>{language === 'ne' ? 'किओस्क' : 'Auto'}</span>
        {autoCycleEnabled && (
          <span className="tabular-nums text-white/75 font-medium">
            {countdownText}
          </span>
        )}
      </button>

      {/* Quiet Fullscreen Toggle */}
      <button
        type="button"
        onClick={onToggleFullscreen}
        aria-label={
          isFullscreen
            ? language === 'ne'
              ? 'पूर्ण स्क्रिन बन्द गर्नुहोस्'
              : 'Exit fullscreen'
            : language === 'ne'
            ? 'पूर्ण स्क्रिनमा देखाउनुहोस्'
            : 'Enter fullscreen'
        }
        className="inline-flex items-center justify-center border border-[#D8DFE7] bg-[#FAFBFD] p-1 text-[#475569] hover:border-[#0C2340]/50 hover:text-[#0C2340] transition-colors shrink-0 cursor-pointer rounded-[3px]"
      >
        {isFullscreen ? (
          <Minimize2 className="h-3.5 w-3.5" aria-hidden="true" />
        ) : (
          <Maximize2 className="h-3.5 w-3.5" aria-hidden="true" />
        )}
      </button>
    </div>
  );
}

