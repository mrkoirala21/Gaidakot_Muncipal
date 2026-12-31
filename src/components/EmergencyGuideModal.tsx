import { useEffect, useState } from 'react';
import {
  Ambulance,
  Check,
  Copy,
  MapPin,
  Phone,
  PhoneCall,
  Pill,
  ShieldAlert,
  Siren,
  X,
} from 'lucide-react';
import type { CriticalServiceItem, HospitalInfo, Language } from '../types/badapatra';
import { toDevanagariDigits } from '../utils/dateTime';

interface EmergencyGuideModalProps {
  isOpen: boolean;
  hospital: HospitalInfo;
  criticalServices: CriticalServiceItem[];
  language: Language;
  onClose: () => void;
}

interface QuickDialEntry {
  id: string;
  titleNe: string;
  titleEn: string;
  subtitleNe: string;
  subtitleEn: string;
  displayNe: string;
  displayEn: string;
  dialNumber: string;
  accent: 'crimson' | 'navy' | 'sage';
  icon: typeof Siren;
}

const AMBULANCE_STEPS = [
  {
    step: 1,
    title: {
      ne: '१०२ वा अस्पतालमा तुरुन्त फोन गर्नुहोस्',
      en: 'Call 102 or Hospital Dispatch Immediately',
    },
    desc: {
      ne: 'बिरामीको अवस्था (दुर्घटना, छाती दुख्नु, सास फेर्न गाह्रो वा प्रसूति) स्पष्ट रूपमा बताउनुहोस्।',
      en: 'Clearly report the condition (trauma, chest pain, breathing distress, or obstetric urgency).',
    },
  },
  {
    step: 2,
    title: {
      ne: 'सही स्थान र चिनो जानकारी दिनुहोस्',
      en: 'Share Exact Location & Landmark',
    },
    desc: {
      ne: 'वडा नं., टोल, नजिकको चोक/विद्यालय वा मन्दिर र आफ्नो सम्पर्क नम्बर नकाटी टिपाउनुहोस्।',
      en: 'Give ward number, street/tole, nearest landmark, and keep your callback number reachable.',
    },
  },
  {
    step: 3,
    title: {
      ne: 'कागजात र आवश्यक औषधि तयार राख्नुहोस्',
      en: 'Gather ID, Cards & Current Medicines',
    },
    desc: {
      ne: 'नागरिकता/परिचयपत्र, स्वास्थ्य बिमा कार्ड र हाल खाइरहेको औषधि वा पुर्जा भए साथमा राख्नुहोस्।',
      en: 'Bring citizenship/ID, Health Insurance card, and any active prescriptions or medicines.',
    },
  },
  {
    step: 4,
    title: {
      ne: 'बाटो खुला राख्नुहोस् र धैर्यपूर्वक पर्खनुहोस्',
      en: 'Keep Access Clear & Follow First-Aid Advice',
    },
    desc: {
      ne: 'स्ट्रेचरका लागि गेट/बाटो खुला राख्नुहोस्। एम्बुलेन्स नआउञ्जेल बिरामीलाई नहल्लाई सुरक्षित राख्नुहोस्।',
      en: 'Clear the gate for stretcher access and avoid moving injured patients unless in immediate danger.',
    },
  },
];

const NATIONAL_HELPLINES = [
  {
    id: 'ambulance-102',
    code: '102',
    codeNe: '१०२',
    labelNe: 'राष्ट्रिय एम्बुलेन्स',
    labelEn: 'Ambulance',
  },
  {
    id: 'police-100',
    code: '100',
    codeNe: '१००',
    labelNe: 'नेपाल प्रहरी',
    labelEn: 'Police',
  },
  {
    id: 'fire-101',
    code: '101',
    codeNe: '१०१',
    labelNe: 'दमकल सेवा',
    labelEn: 'Fire Service',
  },
];

export function EmergencyGuideModal({
  isOpen,
  hospital,
  criticalServices,
  language,
  onClose,
}: EmergencyGuideModalProps) {
  const [copiedId, setCopiedId] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) {
      setCopiedId(null);
      return;
    }
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const emergencyItem = criticalServices.find((c) => c.kind === 'emergency');
  const ambulanceItem = criticalServices.find((c) => c.kind === 'ambulance');
  const pharmacyItem = criticalServices.find((c) => c.kind === 'pharmacy');

  const quickDialList: QuickDialEntry[] = [
    {
      id: 'qd-emergency',
      titleNe: emergencyItem?.title.ne || 'आकस्मिक सेवा',
      titleEn: emergencyItem?.title.en || 'Emergency Ward',
      subtitleNe: emergencyItem?.location.ne || 'भुइँ तल्ला, मुख्य प्रवेशद्वार',
      subtitleEn: emergencyItem?.location.en || 'Ground Floor, Main Gate',
      displayNe: emergencyItem?.phoneNe || hospital.emergencyPhoneNe,
      displayEn: emergencyItem?.phone || hospital.emergencyPhone,
      dialNumber: (emergencyItem?.phone || hospital.emergencyPhone).split('/')[0].trim(),
      accent: 'crimson',
      icon: Siren,
    },
    {
      id: 'qd-ambulance',
      titleNe: ambulanceItem?.title.ne || 'एम्बुलेन्स सेवा',
      titleEn: ambulanceItem?.title.en || 'Ambulance Dispatch',
      subtitleNe: ambulanceItem?.location.ne || 'अस्पताल प्राङ्गण, पार्किङ',
      subtitleEn: ambulanceItem?.location.en || 'Hospital Courtyard',
      displayNe: ambulanceItem?.phoneNe || `१०२ / ${hospital.ambulancePhoneNe}`,
      displayEn: ambulanceItem?.phone || `102 / ${hospital.ambulancePhone}`,
      dialNumber: (ambulanceItem?.phone || hospital.ambulancePhone).split('/')[0].trim(),
      accent: 'navy',
      icon: Ambulance,
    },
    {
      id: 'qd-pharmacy',
      titleNe: pharmacyItem?.title.ne || 'फार्मेसी सेवा',
      titleEn: pharmacyItem?.title.en || 'Hospital Pharmacy',
      subtitleNe: pharmacyItem?.location.ne || 'भुइँ तल्ला, कोठा १०८',
      subtitleEn: pharmacyItem?.location.en || 'Ground Floor, Room 108',
      displayNe: pharmacyItem?.phoneNe || '०७८-५०१२१०',
      displayEn: pharmacyItem?.phone || '078-501210',
      dialNumber: (pharmacyItem?.phone || '078-501210').split('/')[0].trim(),
      accent: 'sage',
      icon: Pill,
    },
  ];

  const handleCopy = async (id: string, value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedId(id);
      window.setTimeout(() => {
        setCopiedId((curr) => (curr === id ? null : curr));
      }, 2000);
    } catch {
      // Clipboard API unavailable in restricted kiosk contexts
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#091A30]/70 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="emergency-guide-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="flex flex-col w-full max-w-4xl max-h-[90vh] rounded-md border border-[#D8DFE7] bg-white shadow-2xl overflow-hidden">
        {/* Dignified Matte Crimson Header with Brass Hairline */}
        <div className="flex items-center justify-between gap-4 bg-[#9E2A2B] border-b-2 border-[#C9A24B] px-5 py-3.5 text-white shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <ShieldAlert className="h-5 w-5 text-[#FDE68A] shrink-0" aria-hidden="true" />
            <div className="min-w-0 leading-tight">
              <h2
                id="emergency-guide-title"
                className="text-[17px] [@media(min-height:800px)]:text-[19px] font-bold tracking-[-0.01em] truncate"
              >
                {language === 'ne'
                  ? 'आकस्मिक सम्पर्क तथा एम्बुलेन्स निर्देशिका'
                  : 'Emergency Quick-Dial & Ambulance Guide'}
              </h2>
              <p className="mt-0.5 text-[11.5px] text-red-100 truncate">
                {language === 'ne'
                  ? '२४ सै घण्टा उपलब्ध · गम्भीर अवस्थामा तुरुन्त १०२ वा अस्पतालको आकस्मिक कक्षमा सम्पर्क गर्नुहोस्'
                  : 'Available 24/7 · In life-threatening emergencies, call 102 or proceed straight to the Emergency Ward'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label={language === 'ne' ? 'बन्द गर्नुहोस्' : 'Close emergency guide'}
            className="rounded-[4px] p-1.5 text-white/85 hover:bg-white/15 hover:text-white transition-colors shrink-0 cursor-pointer"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        {/* Two-Column Architectural Body */}
        <div className="flex-1 min-h-0 grid grid-cols-1 md:grid-cols-12 overflow-y-auto">
          {/* Left: Quick-Dial Directory */}
          <div className="md:col-span-5 bg-[#F7F9FB] border-b md:border-b-0 md:border-r border-[#D8DFE7] p-5 flex flex-col justify-between gap-5">
            <div>
              <h3 className="text-[11px] font-bold uppercase tracking-[0.1em] text-[#9E2A2B] pb-2 border-b border-[#D8DFE7]">
                {language === 'ne' ? 'द्रुत सम्पर्क नम्बरहरू' : 'Direct Quick-Dial'}
              </h3>

              <div className="divide-y divide-[#E5E9F0]">
                {quickDialList.map((entry) => {
                  const Icon = entry.icon;
                  const accentText =
                    entry.accent === 'crimson'
                      ? 'text-[#9E2A2B]'
                      : entry.accent === 'sage'
                      ? 'text-[#1F6F50]'
                      : 'text-[#0C2340]';
                  const btnBg =
                    entry.accent === 'crimson'
                      ? 'bg-[#9E2A2B] hover:bg-[#842223]'
                      : entry.accent === 'sage'
                      ? 'bg-[#1F6F50] hover:bg-[#18583F]'
                      : 'bg-[#0C2340] hover:bg-[#091A30]';
                  const isCopied = copiedId === entry.id;

                  return (
                    <div key={entry.id} className="py-3.5 first:pt-3 last:pb-1">
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-start gap-2.5 min-w-0">
                          <Icon
                            className={`h-4 w-4 mt-0.5 shrink-0 ${accentText}`}
                            aria-hidden="true"
                          />
                          <div className="min-w-0 leading-tight">
                            <div className="text-[14px] font-bold text-[#0F1C2E]">
                              {language === 'ne' ? entry.titleNe : entry.titleEn}
                            </div>
                            <div className="mt-0.5 text-[11px] text-[#5C6B7C]">
                              {language === 'ne' ? entry.subtitleNe : entry.subtitleEn}
                            </div>
                          </div>
                        </div>
                      </div>

                      <div className="mt-2.5 flex items-center gap-2">
                        <a
                          href={`tel:${entry.dialNumber}`}
                          className={`flex-1 inline-flex items-center justify-center gap-2 rounded-[3px] px-3 py-2 text-[13.5px] font-bold text-white tabular-nums transition-colors ${btnBg}`}
                        >
                          <PhoneCall className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                          <span>{language === 'ne' ? entry.displayNe : entry.displayEn}</span>
                        </a>
                        <button
                          type="button"
                          onClick={() => void handleCopy(entry.id, entry.displayEn)}
                          aria-label={
                            language === 'ne'
                              ? `${entry.titleNe} नम्बर कपी गर्नुहोस्`
                              : `Copy ${entry.titleEn} number`
                          }
                          title={language === 'ne' ? 'नम्बर कपी गर्नुहोस्' : 'Copy number'}
                          className="inline-flex items-center justify-center rounded-[3px] border border-[#CBD5E1] bg-white px-2.5 py-2 text-[11.5px] font-semibold text-[#334155] hover:bg-[#EDF2F7] transition-colors shrink-0 cursor-pointer"
                        >
                          {isCopied ? (
                            <Check className="h-3.5 w-3.5 text-[#1F6F50]" aria-hidden="true" />
                          ) : (
                            <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                          )}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* National Emergency Shortcodes */}
            <div className="border-t border-[#D8DFE7] pt-3.5">
              <div className="text-[10.5px] font-bold uppercase tracking-[0.08em] text-[#5C6B7C] mb-2">
                {language === 'ne' ? 'राष्ट्रिय आकस्मिक नम्बर' : 'Nepal Emergency Shortcodes'}
              </div>
              <div className="grid grid-cols-3 gap-2">
                {NATIONAL_HELPLINES.map((hl) => (
                  <a
                    key={hl.id}
                    href={`tel:${hl.code}`}
                    className="flex flex-col items-center rounded-[3px] border border-[#D8DFE7] bg-white py-2 px-1.5 text-center hover:border-[#0C2340] transition-colors"
                  >
                    <span className="text-[16px] font-bold text-[#0C2340] tabular-nums leading-none">
                      {language === 'ne' ? hl.codeNe : hl.code}
                    </span>
                    <span className="mt-1 text-[10px] font-medium text-[#5C6B7C] leading-tight">
                      {language === 'ne' ? hl.labelNe : hl.labelEn}
                    </span>
                  </a>
                ))}
              </div>
            </div>
          </div>

          {/* Right: 4-Step Ambulance Dispatch & Patient Preparation Guide */}
          <div className="md:col-span-7 bg-white p-5 flex flex-col justify-between gap-4">
            <div>
              <div className="flex items-center justify-between gap-2 pb-2 border-b border-[#E5E9F0]">
                <h3 className="text-[11px] font-bold uppercase tracking-[0.1em] text-[#0C2340]">
                  {language === 'ne'
                    ? 'एम्बुलेन्स बोलाउने र प्राथमिक तयारी विधि'
                    : 'Ambulance Dispatch & Preparation Steps'}
                </h3>
                <span className="text-[10.5px] font-semibold text-[#1F6F50]">
                  {language === 'ne' ? '२४ सै घण्टा सेवा' : '24/7 Dispatch'}
                </span>
              </div>

              <ol className="divide-y divide-[#E5E9F0]">
                {AMBULANCE_STEPS.map((item) => {
                  const num =
                    language === 'ne'
                      ? toDevanagariDigits(String(item.step).padStart(2, '0'))
                      : String(item.step).padStart(2, '0');

                  return (
                    <li key={item.step} className="flex items-start gap-3.5 py-3">
                      <span
                        aria-hidden="true"
                        className="text-[19px] font-bold leading-none text-[#C9A24B] tabular-nums pt-0.5 shrink-0"
                      >
                        {num}
                      </span>
                      <div className="min-w-0 leading-snug">
                        <h4 className="text-[14px] font-bold text-[#0F1C2E]">
                          {language === 'ne' ? item.title.ne : item.title.en}
                        </h4>
                        <p className="mt-0.5 text-[12.5px] text-[#4A5568]">
                          {language === 'ne' ? item.desc.ne : item.desc.en}
                        </p>
                      </div>
                    </li>
                  );
                })}
              </ol>
            </div>

            {/* Emergency Entrance Strip */}
            <div className="flex items-center justify-between gap-3 border-t border-[#D8DFE7] bg-[#FAFBFD] px-3.5 py-2.5 rounded-[3px]">
              <div className="flex items-center gap-2 text-[12px] text-[#334155]">
                <MapPin className="h-4 w-4 text-[#9E2A2B] shrink-0" aria-hidden="true" />
                <span>
                  <strong className="text-[#0C2340]">
                    {language === 'ne' ? 'आकस्मिक प्रवेशद्वार:' : 'Emergency Entrance:'}
                  </strong>{' '}
                  {emergencyItem
                    ? language === 'ne'
                      ? emergencyItem.location.ne
                      : emergencyItem.location.en
                    : language === 'ne'
                    ? 'भुइँ तल्ला, मुख्य प्रवेशद्वार'
                    : 'Ground Floor, Main Gate'}
                </span>
              </div>
              <span className="inline-flex items-center gap-1 text-[12px] font-bold text-[#9E2A2B] tabular-nums whitespace-nowrap shrink-0">
                <Phone className="h-3.5 w-3.5" aria-hidden="true" />
                {language === 'ne' ? hospital.emergencyPhoneNe : hospital.emergencyPhone}
              </span>
            </div>
          </div>
        </div>

        {/* Footer Close Row */}
        <div className="flex items-center justify-between gap-3 border-t border-[#D8DFE7] bg-[#F7F9FB] px-5 py-2.5 shrink-0">
          <span className="text-[11px] text-[#5C6B7C]">
            {language === 'ne' ? hospital.name.ne : hospital.name.en} ·{' '}
            {language === 'ne' ? hospital.municipality.ne : hospital.municipality.en}
          </span>
          <button
            type="button"
            onClick={onClose}
            className="rounded-[3px] bg-[#0C2340] px-4 py-1.5 text-[12.5px] font-semibold text-white hover:bg-[#091A30] transition-colors cursor-pointer"
          >
            {language === 'ne' ? 'बन्द गर्नुहोस्' : 'Close'}
          </button>
        </div>
      </div>
    </div>
  );
}
