import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  type User as FirebaseUser,
} from 'firebase/auth';
import defaultBadapatraJson from './data/badapatraData.json';
import type {
  BadapatraData,
  CalendarType,
  DepartmentId,
  Language,
} from './types/badapatra';
import {
  DEPARTMENT_ORDER,
  STORAGE_KEY,
  getNextDepartmentId,
  mergeStoredData,
  parseHashToDepartment,
} from './utils/charter';
import {
  auth,
  checkIsAuthorizedAdmin,
  googleProvider,
  publishLiveCharter,
  subscribeToLiveCharter,
  testConnection,
} from './firebase';
import { HeaderBar } from './components/HeaderBar';
import { DepartmentTabs } from './components/DepartmentTabs';
import { CharterControls } from './components/CharterControls';
import { CharterTable } from './components/CharterTable';
import { CriticalServicesPanel } from './components/CriticalServicesPanel';
import { DoctorsOnDutyPanel } from './components/DoctorsOnDutyPanel';
import { InsuranceGuidePanel } from './components/InsuranceGuidePanel';
import { OfficialsStrip } from './components/OfficialsStrip';
import { FooterTicker } from './components/FooterTicker';
import { StaffPinModal } from './components/StaffPinModal';
import { AdminEditModal } from './components/AdminEditModal';
import { EmergencyGuideModal } from './components/EmergencyGuideModal';
import { computePixelShiftOffset, type PixelShiftOffset } from './utils/pixelShift';
import { getNepalTimeParts, toDevanagariDigits } from './utils/dateTime';

const LAST_SYNCED_STORAGE_KEY = 'gbh_badapatra_last_synced_v1';

function formatSyncTimeLabel(iso: string | null, language: Language): string | null {
  if (!iso) return null;
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return null;
  const parts = getNepalTimeParts(date);
  const timeStr = `${parts.hours12}:${parts.minutes}`;
  return language === 'ne'
    ? toDevanagariDigits(timeStr)
    : `${timeStr} ${parts.periodEn}`;
}

const defaultData = defaultBadapatraJson as BadapatraData;

function loadInitialData(): { data: BadapatraData; hasOverrides: boolean } {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return { data: defaultData, hasOverrides: false };
    return { data: mergeStoredData(defaultData, raw), hasOverrides: true };
  } catch {
    return { data: defaultData, hasOverrides: false };
  }
}

export default function App() {
  const initialLoaded = useMemo(() => loadInitialData(), []);
  const [charterData, setCharterData] = useState<BadapatraData>(initialLoaded.data);
  const [hasOverrides, setHasOverrides] = useState<boolean>(initialLoaded.hasOverrides);

  const [language, setLanguage] = useState<Language>('ne');
  const [calendar, setCalendar] = useState<CalendarType>('bs');
  const [activeDeptId, setActiveDeptId] = useState<DepartmentId>(() =>
    parseHashToDepartment(window.location.hash, DEPARTMENT_ORDER)
  );
  // Auto-start kiosk rotation and bilingual cycling on load for unattended 16:9 lobby LED TVs
  const [autoCycleEnabled, setAutoCycleEnabled] = useState<boolean>(true);
  const [autoLangEnabled, setAutoLangEnabled] = useState<boolean>(true);
  const [sidebarPanel, setSidebarPanel] = useState<'doctors' | 'insurance'>('doctors');
  const [cycleKey, setCycleKey] = useState<number>(0);
  const [secondsRemaining, setSecondsRemaining] = useState<number>(
    initialLoaded.data.hospital.autoCycleSeconds || 15
  );
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);
  const [isPinModalOpen, setIsPinModalOpen] = useState<boolean>(false);
  const [isAdminOpen, setIsAdminOpen] = useState<boolean>(false);
  const [isEmergencyGuideOpen, setIsEmergencyGuideOpen] = useState<boolean>(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Smart offline & last-synced state for hospital lobby reliability
  const [isOnline, setIsOnline] = useState<boolean>(() =>
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );
  const [lastSyncedIso, setLastSyncedIso] = useState<string | null>(() => {
    try {
      return window.localStorage.getItem(LAST_SYNCED_STORAGE_KEY);
    } catch {
      return null;
    }
  });

  // Gentle pixel-shift offset (±2px) to prevent LED/OLED burn-in during 24/7 operation
  const [pixelShift, setPixelShift] = useState<PixelShiftOffset>({ x: 0, y: 0 });

  // Firebase Auth & Live Publishing State
  const [authUser, setAuthUser] = useState<FirebaseUser | null>(null);
  const [isAdminAuthorized, setIsAdminAuthorized] = useState<boolean>(false);
  const [isPublishing, setIsPublishing] = useState<boolean>(false);

  const cycleIntervalSeconds = charterData.hospital.autoCycleSeconds || 15;

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
    window.setTimeout(() => {
      setToastMessage((curr) => (curr === msg ? null : curr));
    }, 3200);
  }, []);

  // Mandatory boot connection check + live Firestore charter subscription
  useEffect(() => {
    void testConnection();

    const unsubscribeCharter = subscribeToLiveCharter(
      (remoteData) => {
        if (!remoteData) return;
        const merged = mergeStoredData(defaultData, JSON.stringify(remoteData));
        setCharterData(merged);
        setHasOverrides(true);
        const nowIso = new Date().toISOString();
        setLastSyncedIso(nowIso);
        try {
          window.localStorage.setItem(LAST_SYNCED_STORAGE_KEY, nowIso);
          window.localStorage.setItem(STORAGE_KEY, JSON.stringify(merged));
        } catch {
          // Ignore storage quota errors gracefully
        }
      },
      () => {
        // Keep local/default charter visible seamlessly if offline or permission issue
      }
    );

    const unsubscribeAuth = onAuthStateChanged(auth, (user) => {
      setAuthUser(user);
      if (!user) {
        setIsAdminAuthorized(false);
        return;
      }
      void checkIsAuthorizedAdmin(user.uid, user.email, user.emailVerified).then(
        setIsAdminAuthorized
      );
    });

    return () => {
      unsubscribeCharter();
      unsubscribeAuth();
    };
  }, []);

  // Track browser network connectivity for offline notice
  useEffect(() => {
    const onOnline = () => setIsOnline(true);
    const onOffline = () => setIsOnline(false);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

  // Subtle LED/OLED pixel-shift protection (updates every 15s, max ±2px)
  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return;

    const startTs = Date.now();
    const timer = window.setInterval(() => {
      setPixelShift(computePixelShiftOffset(Date.now() - startTs, 2, 360000));
    }, 15000);
    return () => window.clearInterval(timer);
  }, []);

  // Sync URL hash <-> active department
  const selectDepartment = useCallback(
    (id: DepartmentId) => {
      setActiveDeptId(id);
      setCycleKey((k) => k + 1);
      setSecondsRemaining(cycleIntervalSeconds);
      if (window.location.hash !== `#${id}`) {
        window.history.replaceState(null, '', `#${id}`);
      }
    },
    [cycleIntervalSeconds]
  );

  useEffect(() => {
    const onHashChange = () => {
      setActiveDeptId(parseHashToDepartment(window.location.hash, DEPARTMENT_ORDER));
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  // Keep <html lang="..."> synced with toggle
  useEffect(() => {
    document.documentElement.lang = language === 'ne' ? 'ne' : 'en';
  }, [language]);

  // Listen to fullscreen state changes
  useEffect(() => {
    const onFullscreenChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener('fullscreenchange', onFullscreenChange);
    return () => document.removeEventListener('fullscreenchange', onFullscreenChange);
  }, []);

  // Kiosk Auto-Cycle timer (pauses cleanly when any modal/overlay is open)
  const isAnyOverlayOpen = isAdminOpen || isPinModalOpen || isEmergencyGuideOpen;

  useEffect(() => {
    if (!autoCycleEnabled || isAnyOverlayOpen) {
      return;
    }

    setSecondsRemaining(cycleIntervalSeconds);
    const interval = window.setInterval(() => {
      setSecondsRemaining((prev) => {
        if (prev <= 1) {
          setActiveDeptId((curr) => {
            const next = getNextDepartmentId(curr, DEPARTMENT_ORDER, 1);
            if (window.location.hash !== `#${next}`) {
              window.history.replaceState(null, '', `#${next}`);
            }
            // Alternate Nepali/English after completing a full 4-department pass
            if (autoLangEnabled && next === DEPARTMENT_ORDER[0]) {
              setLanguage((lang) => (lang === 'ne' ? 'en' : 'ne'));
            }
            return next;
          });
          setSidebarPanel((panel) => (panel === 'doctors' ? 'insurance' : 'doctors'));
          setCycleKey((k) => k + 1);
          return cycleIntervalSeconds;
        }
        return prev - 1;
      });
    }, 1000);

    return () => window.clearInterval(interval);
  }, [autoCycleEnabled, autoLangEnabled, isAnyOverlayOpen, cycleIntervalSeconds]);

  const handleStepDepartment = (direction: 1 | -1) => {
    const next = getNextDepartmentId(activeDeptId, DEPARTMENT_ORDER, direction);
    selectDepartment(next);
  };

  const handleToggleFullscreen = async () => {
    try {
      if (!document.fullscreenElement) {
        await document.documentElement.requestFullscreen();
      } else {
        await document.exitFullscreen();
      }
    } catch {
      showToast(
        language === 'ne'
          ? 'यो ब्राउजरमा पूर्ण स्क्रिन उपलब्ध छैन।'
          : 'Fullscreen mode is not supported in this browser.'
      );
    }
  };

  const handleSaveLocal = (nextData: BadapatraData) => {
    setCharterData(nextData);
    setHasOverrides(true);
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(nextData));
    } catch {
      // Ignore quota errors gracefully
    }
    showToast(
      language === 'ne'
        ? 'बडापत्र विवरण यही ब्राउजरमा सुरक्षित गरियो।'
        : 'Citizen Charter saved locally on this device.'
    );
  };

  const handlePublishLive = async (nextData: BadapatraData) => {
    setIsPublishing(true);
    try {
      await publishLiveCharter(nextData);
      setCharterData(nextData);
      setHasOverrides(true);
      const nowIso = new Date().toISOString();
      setLastSyncedIso(nowIso);
      try {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(nextData));
        window.localStorage.setItem(LAST_SYNCED_STORAGE_KEY, nowIso);
      } catch {
        // Ignore quota errors gracefully
      }
      showToast(
        language === 'ne'
          ? 'बडापत्र सबै टिभी र फोनमा लाइव प्रकाशित गरियो।'
          : 'Charter published live to all TVs and phones.'
      );
    } finally {
      setIsPublishing(false);
    }
  };

  const handleSignIn = async () => {
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (error) {
      showToast(
        language === 'ne'
          ? 'गुगल साइन इन पूरा हुन सकेन।'
          : error instanceof Error
          ? error.message
          : 'Google sign-in failed.'
      );
    }
  };

  const handleSignOut = async () => {
    try {
      await signOut(auth);
    } catch {
      // Ignore sign-out errors
    }
  };

  const handleResetDefaults = () => {
    setCharterData(defaultData);
    setHasOverrides(false);
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      // Ignore storage errors gracefully
    }
    showToast(
      language === 'ne'
        ? 'बडापत्र मूल विवरणमा रिसेट गरियो।'
        : 'Charter reset to default data.'
    );
  };

  const activeDepartment =
    charterData.departments.find((d) => d.id === activeDeptId) ??
    charterData.departments[0];
  const lastSyncedLabel = formatSyncTimeLabel(lastSyncedIso, language);

  return (
    <div className="h-screen w-full overflow-hidden bg-white text-[#0F1C2E]">
      {/* Inner pixel-shifted signage canvas (keeps modals/toast viewport-fixed) */}
      <div
        className="h-full w-full flex flex-col overflow-hidden bg-white transition-transform duration-[2000ms] ease-in-out"
        style={{
          transform: `translate3d(${pixelShift.x}px, ${pixelShift.y}px, 0)`,
        }}
      >
        <HeaderBar
          hospital={charterData.hospital}
          language={language}
          calendar={calendar}
          onToggleLanguage={() => setLanguage((prev) => (prev === 'ne' ? 'en' : 'ne'))}
          onToggleCalendar={() => setCalendar((prev) => (prev === 'bs' ? 'ad' : 'bs'))}
        />

        <DepartmentTabs
          departments={charterData.departments}
          activeId={activeDeptId}
          language={language}
          autoCycleEnabled={autoCycleEnabled && !isAnyOverlayOpen}
          cycleKey={cycleKey}
          autoCycleSeconds={cycleIntervalSeconds}
          onSelect={selectDepartment}
          trailingControls={
            <CharterControls
              language={language}
              autoCycleEnabled={autoCycleEnabled}
              autoLangEnabled={autoLangEnabled}
              secondsRemaining={secondsRemaining}
              onToggleAutoCycle={() => {
                setAutoCycleEnabled((prev) => {
                  const next = !prev;
                  if (next) {
                    setSecondsRemaining(cycleIntervalSeconds);
                    setCycleKey((k) => k + 1);
                  }
                  return next;
                });
              }}
              onToggleAutoLang={() => setAutoLangEnabled((prev) => !prev)}
              onStepDepartment={handleStepDepartment}
              isFullscreen={isFullscreen}
              onToggleFullscreen={handleToggleFullscreen}
            />
          }
        />

        {/* Unified Architectural 16:9 Split Board — zero nested floating card soup */}
        <main className="flex-1 min-h-0 flex flex-col overflow-hidden">
          <div className="flex-1 min-h-0 mx-auto w-full max-w-[1920px] grid grid-cols-12 overflow-hidden">
            <div className="col-span-9 min-h-0 flex flex-col overflow-hidden bg-white">
              <CharterTable
                key={activeDeptId}
                department={activeDepartment}
                language={language}
                autoScrollEnabled={autoCycleEnabled && !isAnyOverlayOpen}
                cycleDurationSeconds={cycleIntervalSeconds}
              />
            </div>

            <aside className="col-span-3 min-h-0 flex flex-col bg-[#F7F9FB] border-l border-[#D8DFE7] overflow-hidden">
              <CriticalServicesPanel
                items={charterData.criticalServices}
                language={language}
                onOpenEmergencyGuide={() => setIsEmergencyGuideOpen(true)}
              />

              {/* Compact Underlined Switcher: On-Duty Doctors / Insurance Guide */}
              <section
                aria-label={
                  sidebarPanel === 'doctors'
                    ? language === 'ne'
                      ? 'आजको चिकित्सक तालिका'
                      : 'Doctors on Duty Today'
                    : language === 'ne'
                    ? 'स्वास्थ्य बिमा तथा निःशुल्क सेवा प्रक्रिया'
                    : 'Health Insurance and Free Service Steps'
                }
                className="flex-1 min-h-0 flex flex-col px-5 [@media(min-height:800px)]:px-6 pt-2 [@media(min-height:800px)]:pt-2.5 pb-2.5 [@media(min-height:800px)]:pb-3.5 border-t border-[#D8DFE7]"
              >
                <div
                  role="tablist"
                  className="flex items-center gap-4 border-b border-[#E5E9F0] shrink-0"
                >
                  <button
                    type="button"
                    role="tab"
                    aria-selected={sidebarPanel === 'doctors'}
                    onClick={() => setSidebarPanel('doctors')}
                    className={`-mb-px pb-1.5 text-[11px] font-bold uppercase tracking-[0.06em] border-b-2 transition-colors whitespace-nowrap cursor-pointer ${
                      sidebarPanel === 'doctors'
                        ? 'border-[#0C2340] text-[#0C2340]'
                        : 'border-transparent text-[#7C8B9C] hover:text-[#0C2340]'
                    }`}
                  >
                    {language === 'ne' ? 'आजको चिकित्सक' : 'Doctors Today'}
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={sidebarPanel === 'insurance'}
                    onClick={() => setSidebarPanel('insurance')}
                    className={`-mb-px pb-1.5 text-[11px] font-bold uppercase tracking-[0.06em] border-b-2 transition-colors whitespace-nowrap cursor-pointer ${
                      sidebarPanel === 'insurance'
                        ? 'border-[#0C2340] text-[#0C2340]'
                        : 'border-transparent text-[#7C8B9C] hover:text-[#0C2340]'
                    }`}
                  >
                    {language === 'ne' ? 'बिमा प्रक्रिया' : 'Insurance Guide'}
                  </button>
                </div>

                {sidebarPanel === 'doctors' ? (
                  <DoctorsOnDutyPanel
                    doctors={charterData.doctorsOnDuty}
                    language={language}
                  />
                ) : (
                  <InsuranceGuidePanel
                    steps={charterData.insuranceSteps}
                    language={language}
                    embedded
                  />
                )}
              </section>
            </aside>
          </div>
        </main>

        <OfficialsStrip
          officials={charterData.officials}
          language={language}
        />

        <FooterTicker
          hospital={charterData.hospital}
          notices={charterData.notices}
          language={language}
          isOnline={isOnline}
          lastSyncedLabel={lastSyncedLabel}
          onOpenAdmin={() => setIsPinModalOpen(true)}
          hasCustomOverrides={hasOverrides}
        />
      </div>

      <StaffPinModal
        isOpen={isPinModalOpen}
        language={language}
        onClose={() => setIsPinModalOpen(false)}
        onSuccess={() => {
          setIsPinModalOpen(false);
          setIsAdminOpen(true);
        }}
      />

      <AdminEditModal
        isOpen={isAdminOpen}
        data={charterData}
        initialDepartmentId={activeDeptId}
        language={language}
        authUser={authUser}
        isAdminAuthorized={isAdminAuthorized}
        isPublishing={isPublishing}
        onSignIn={handleSignIn}
        onSignOut={handleSignOut}
        onPublishLive={handlePublishLive}
        onClose={() => setIsAdminOpen(false)}
        onSave={handleSaveLocal}
        onResetDefaults={handleResetDefaults}
      />

      <EmergencyGuideModal
        isOpen={isEmergencyGuideOpen}
        hospital={charterData.hospital}
        criticalServices={charterData.criticalServices}
        language={language}
        onClose={() => setIsEmergencyGuideOpen(false)}
      />

      {/* Ephemeral toast notification for save/publish/reset/fullscreen feedback */}
      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-14 right-4 z-50 rounded-[3px] bg-[#0C2340] px-4 py-2 text-sm font-medium text-white shadow-lg"
        >
          {toastMessage}
        </div>
      )}
    </div>
  );
}
