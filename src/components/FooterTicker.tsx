import { Lock, WifiOff } from 'lucide-react';
import type { HospitalInfo, Language, NoticeItem } from '../types/badapatra';

interface FooterTickerProps {
  hospital: HospitalInfo;
  notices: NoticeItem[];
  language: Language;
  isOnline: boolean;
  lastSyncedLabel: string | null;
  onOpenAdmin: () => void;
  hasCustomOverrides: boolean;
}

export function FooterTicker({
  hospital,
  notices,
  language,
  isOnline,
  lastSyncedLabel,
  onOpenAdmin,
  hasCustomOverrides,
}: FooterTickerProps) {
  const displayNotices = notices.length > 0 ? notices : [];

  return (
    <footer className="shrink-0 z-20 bg-[#091A30] text-white border-t border-[#162D4A]">
      <div className="flex items-stretch">
        {/* Matte Crimson Civic Notice Lead */}
        <div className="flex items-center bg-[#9E2A2B] px-4 py-2 shrink-0 text-[12px] font-bold tracking-[0.04em] uppercase whitespace-nowrap">
          <span>{language === 'ne' ? 'सूचना' : 'Notice'}</span>
        </div>

        {/* Scrolling Ticker Area */}
        <div
          className="ticker-wrapper relative flex-1 overflow-hidden py-2 px-4"
          aria-live="off"
        >
          {displayNotices.length > 0 ? (
            <div className="ticker-track items-center gap-12">
              {[...displayNotices, ...displayNotices].map((notice, idx) => (
                <span
                  key={`${notice.id}-${idx}`}
                  className="inline-flex items-center gap-3 text-[13.5px] [@media(min-height:800px)]:text-[14.5px] font-normal text-[#E6ECF3] whitespace-nowrap"
                >
                  <span aria-hidden="true" className="h-1 w-1 rounded-full bg-[#C9A24B]" />
                  <span>
                    {language === 'ne' ? notice.text.ne : notice.text.en}
                  </span>
                </span>
              ))}
            </div>
          ) : (
            <span className="text-[13px] text-[#C8D4E3]">
              {language === 'ne' ? hospital.websiteNote.ne : hospital.websiteNote.en}
            </span>
          )}
        </div>

        {/* Subtle Offline / Last-Synced Notice */}
        <div
          className="flex items-center gap-1.5 border-l border-white/10 bg-[#071528] px-3 shrink-0 text-[10.5px] font-medium whitespace-nowrap"
          aria-label={
            isOnline
              ? language === 'ne'
                ? 'अनलाइन सिंक अवस्था'
                : 'Online sync status'
              : language === 'ne'
              ? 'अफलाइन सुरक्षित मोड'
              : 'Offline cached mode'
          }
        >
          {isOnline ? (
            <>
              <span
                className="h-1.5 w-1.5 rounded-full bg-[#38A169] shrink-0"
                aria-hidden="true"
              />
              <span className="text-[#B8C7D9] tabular-nums">
                {lastSyncedLabel
                  ? language === 'ne'
                    ? `अद्यावधिक ${lastSyncedLabel}`
                    : `Synced ${lastSyncedLabel}`
                  : language === 'ne'
                  ? 'लाइभ जडित'
                  : 'Live'}
              </span>
            </>
          ) : (
            <>
              <WifiOff className="h-3 w-3 text-[#ECC94B] shrink-0" aria-hidden="true" />
              <span className="text-[#F6E05E]">
                {language === 'ne' ? 'अफलाइन · सुरक्षित' : 'Offline · Cached'}
              </span>
            </>
          )}
        </div>

        {/* Discreet PIN-locked Admin Edit Control */}
        <div className="flex items-center border-l border-white/10 bg-[#061324] px-3 shrink-0">
          <button
            type="button"
            onClick={onOpenAdmin}
            className="inline-flex items-center gap-1.5 px-2 py-1 text-[11.5px] font-medium text-[#A9B8CA] hover:text-white transition-colors whitespace-nowrap cursor-pointer focus-visible:outline-1 focus-visible:outline-[#C9A24B]"
            aria-label={
              language === 'ne'
                ? 'बडापत्र अद्यावधिक गर्नुहोस् (Admin Edit)'
                : 'Open Admin Edit modal'
            }
          >
            <Lock className="h-3 w-3 shrink-0 opacity-80" aria-hidden="true" />
            <span>{language === 'ne' ? 'अद्यावधिक' : 'Admin'}</span>
            {hasCustomOverrides && (
              <span className="sr-only">
                {language === 'ne' ? '(संशोधित)' : '(modified)'}
              </span>
            )}
          </button>
        </div>
      </div>
    </footer>
  );
}

