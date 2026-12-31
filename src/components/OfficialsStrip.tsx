import { useEffect, useState } from 'react';
import { Phone, User } from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import type { Language, OfficialProfile } from '../types/badapatra';

interface OfficialsStripProps {
  officials: OfficialProfile[];
  language: Language;
}

function OfficialAvatar({
  official,
  language,
}: {
  official: OfficialProfile;
  language: Language;
}) {
  const [imgError, setImgError] = useState(false);

  useEffect(() => {
    setImgError(false);
  }, [official.photo]);

  if (!official.photo || imgError) {
    return (
      <div
        className="flex h-12 w-12 [@media(min-height:800px)]:h-14 [@media(min-height:800px)]:w-14 shrink-0 items-center justify-center rounded-[3px] bg-[#EEF2F6] text-[#0C2340] ring-1 ring-[#D8DFE7]"
        aria-hidden="true"
      >
        <User className="h-5 w-5" />
      </div>
    );
  }

  return (
    <div className="h-12 w-12 [@media(min-height:800px)]:h-14 [@media(min-height:800px)]:w-14 shrink-0 overflow-hidden rounded-[3px] ring-1 ring-[#D0D8E2] bg-[#EEF2F6]">
      <img
        src={official.photo}
        alt={
          language === 'ne'
            ? `${official.role.ne} ${official.name.ne}`
            : `${official.role.en} ${official.name.en}`
        }
        referrerPolicy="no-referrer"
        onError={() => setImgError(true)}
        className="h-full w-full object-cover object-top scale-[1.45] origin-[50%_14%]"
      />
    </div>
  );
}

export function OfficialsStrip({ officials, language }: OfficialsStripProps) {
  if (!officials.length) return null;

  const qrUrl =
    typeof window !== 'undefined'
      ? `${window.location.origin}${window.location.pathname}`
      : 'https://gaidakotbasichospital.gov.np';

  return (
    <section
      aria-label={
        language === 'ne'
          ? 'अस्पतालका प्रमुख पदाधिकारी तथा सम्पर्क अधिकारीहरू'
          : 'Key Hospital Officials and Contact Officers'
      }
      className="shrink-0 bg-white border-t border-[#D8DFE7]"
    >
      <div className="mx-auto max-w-[1920px] flex items-stretch divide-x divide-[#E5E9F0]">
        <div className="flex-1 min-w-0 grid grid-cols-3 divide-x divide-[#E5E9F0]">
          {officials.map((official) => {
            const displayPhone =
              language === 'ne' ? official.phoneNe : official.phone;

            return (
              <article
                key={official.id}
                className="flex items-center gap-3 px-4 [@media(min-height:800px)]:px-6 py-2 [@media(min-height:800px)]:py-2.5 min-w-0"
              >
                <OfficialAvatar official={official} language={language} />

                <div className="min-w-0 flex-1 leading-tight">
                  <div className="flex items-baseline justify-between gap-2">
                    <p className="text-[10px] [@media(min-height:800px)]:text-[11px] font-semibold uppercase tracking-[0.05em] text-[#9E2A2B] truncate">
                      {language === 'ne' ? official.role.ne : official.role.en}
                    </p>
                  </div>
                  <h3 className="mt-0.5 text-[13.5px] [@media(min-height:800px)]:text-[15px] font-bold text-[#0C2340] truncate">
                    {language === 'ne' ? official.name.ne : official.name.en}
                  </h3>
                  <a
                    href={`tel:${official.phone}`}
                    className="mt-0.5 inline-flex items-center gap-1 text-[12px] [@media(min-height:800px)]:text-[13px] font-semibold text-[#334155] hover:text-[#9E2A2B] tabular-nums whitespace-nowrap transition-colors"
                  >
                    <Phone className="h-3 w-3 shrink-0 text-[#7C8B9C]" aria-hidden="true" />
                    <span>{displayPhone}</span>
                  </a>
                </div>
              </article>
            );
          })}
        </div>

        {/* Scannable Phone QR Cell */}
        <div className="shrink-0 flex items-center gap-2.5 bg-[#FAFBFD] px-3.5 [@media(min-height:800px)]:px-5 py-2 [@media(min-height:800px)]:py-2.5">
          <div className="rounded-[2px] border border-[#D8DFE7] bg-white p-1 shrink-0">
            <QRCodeSVG
              value={qrUrl}
              size={46}
              bgColor="#FFFFFF"
              fgColor="#0C2340"
              level="M"
              title={
                language === 'ne'
                  ? 'मोबाइलमा नागरिक बडापत्र खोल्न स्क्यान गर्नुहोस्'
                  : 'Scan to open Citizen Charter on your phone'
              }
            />
          </div>
          <div className="leading-tight">
            <div className="text-[11px] [@media(min-height:800px)]:text-[12px] font-bold text-[#0C2340] whitespace-nowrap">
              {language === 'ne' ? 'फोनमा हेर्नुहोस्' : 'View on Phone'}
            </div>
            <div className="mt-0.5 text-[10px] [@media(min-height:800px)]:text-[10.5px] font-medium text-[#5C6B7C] whitespace-nowrap">
              {language === 'ne' ? 'क्यामेराले स्क्यान गर्नुहोस्' : 'Scan QR code'}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

