import { useEffect, useState } from 'react';
import { Delete, Lock, X } from 'lucide-react';
import type { Language } from '../types/badapatra';
import { getActivePinHash, isValidPinFormat, verifyPin } from '../utils/pin';

interface StaffPinModalProps {
  isOpen: boolean;
  language: Language;
  onClose: () => void;
  onSuccess: () => void;
}

export function StaffPinModal({
  isOpen,
  language,
  onClose,
  onSuccess,
}: StaffPinModalProps) {
  const [pin, setPin] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [checking, setChecking] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setPin('');
      setError(null);
      setChecking(false);
    }
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const submitPin = async (candidate: string) => {
    if (!isValidPinFormat(candidate)) {
      setError(
        language === 'ne'
          ? 'कृपया ४ देखि ६ अङ्कको पिन राख्नुहोस्।'
          : 'Please enter a 4 to 6 digit PIN.'
      );
      return;
    }
    setChecking(true);
    setError(null);
    try {
      const expectedHash = await getActivePinHash();
      const ok = await verifyPin(candidate, expectedHash);
      if (ok) {
        onSuccess();
      } else {
        setPin('');
        setError(
          language === 'ne'
            ? 'पिन गलत भयो। कृपया पुनः प्रयास गर्नुहोस्।'
            : 'Incorrect PIN. Please try again.'
        );
      }
    } finally {
      setChecking(false);
    }
  };

  const appendDigit = (digit: string) => {
    if (pin.length >= 6 || checking) return;
    setError(null);
    setPin((prev) => prev + digit);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F172A]/65 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="staff-pin-title"
    >
      <div className="w-full max-w-sm rounded-md border border-[#D8DFE7] bg-white shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between bg-[#0C2340] px-5 py-3.5 text-white border-b-2 border-[#C9A24B]">
          <div className="flex items-center gap-2">
            <Lock className="h-4 w-4 text-[#C9A24B]" aria-hidden="true" />
            <h2 id="staff-pin-title" className="text-base font-bold">
              {language === 'ne' ? 'कर्मचारी पिन प्रमाणीकरण' : 'Staff PIN Lock'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={language === 'ne' ? 'बन्द गर्नुहोस्' : 'Close dialog'}
            className="rounded-lg p-1 text-white/80 hover:bg-white/15 hover:text-white cursor-pointer"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            void submitPin(pin);
          }}
          className="p-5 space-y-4"
        >
          <p className="text-xs text-[#475569] text-center">
            {language === 'ne'
              ? 'नागरिक बडापत्र अद्यावधिक गर्न कर्मचारी पिन प्रविष्ट गर्नुहोस्।'
              : 'Enter the staff PIN to unlock Citizen Charter editing.'}
          </p>

          <input
            type="password"
            inputMode="numeric"
            autoFocus
            maxLength={6}
            value={pin}
            onChange={(e) => {
              const cleaned = e.target.value.replace(/\D/g, '').slice(0, 6);
              setError(null);
              setPin(cleaned);
            }}
            placeholder="••••"
            aria-label={language === 'ne' ? 'कर्मचारी पिन' : 'Staff PIN'}
            className="w-full rounded-[4px] border border-[#CBD5E1] bg-[#F7F9FB] px-4 py-2.5 text-center text-2xl font-bold tracking-[0.45em] text-[#0C2340] tabular-nums focus:border-[#0C2340] focus:bg-white focus:outline-none"
          />

          {error && (
            <p
              role="alert"
              className="text-center text-xs font-semibold text-[#9E2A2B]"
            >
              {error}
            </p>
          )}

          {/* Touch-friendly keypad for kiosk screens */}
          <div className="grid grid-cols-3 gap-2">
            {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((digit) => (
              <button
                key={digit}
                type="button"
                onClick={() => appendDigit(digit)}
                className="rounded-[4px] border border-[#D8DFE7] bg-[#F7F9FB] py-2.5 text-lg font-bold text-[#0C2340] hover:bg-[#EDF1F6] hover:border-[#0C2340]/40 tabular-nums cursor-pointer"
              >
                {digit}
              </button>
            ))}
            <button
              type="button"
              onClick={() => {
                setPin('');
                setError(null);
              }}
              className="rounded-[4px] border border-[#D8DFE7] bg-white py-2.5 text-xs font-bold text-[#5C6B7C] hover:bg-[#F3F5F7] cursor-pointer"
            >
              {language === 'ne' ? 'मेट्नुहोस्' : 'Clear'}
            </button>
            <button
              type="button"
              onClick={() => appendDigit('0')}
              className="rounded-[4px] border border-[#D8DFE7] bg-[#F7F9FB] py-2.5 text-lg font-bold text-[#0C2340] hover:bg-[#EDF1F6] hover:border-[#0C2340]/40 tabular-nums cursor-pointer"
            >
              0
            </button>
            <button
              type="button"
              onClick={() => setPin((prev) => prev.slice(0, -1))}
              aria-label={language === 'ne' ? 'अन्तिम अङ्क हटाउनुहोस्' : 'Backspace'}
              className="flex items-center justify-center rounded-[4px] border border-[#D8DFE7] bg-white py-2.5 text-[#334155] hover:bg-[#F3F5F7] cursor-pointer"
            >
              <Delete className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>

          <div className="flex items-center gap-2 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 rounded-[4px] border border-[#D8DFE7] bg-white py-2 text-sm font-semibold text-[#3B4856] hover:bg-[#F3F5F7] cursor-pointer"
            >
              {language === 'ne' ? 'रद्द' : 'Cancel'}
            </button>
            <button
              type="submit"
              disabled={checking || pin.length < 4}
              className="flex-1 rounded-[4px] bg-[#0C2340] py-2 text-sm font-bold text-white hover:bg-[#091A30] disabled:opacity-50 cursor-pointer"
            >
              {checking
                ? language === 'ne'
                  ? 'जाँच हुँदै...'
                  : 'Checking...'
                : language === 'ne'
                ? 'खोल्नुहोस्'
                : 'Unlock'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
