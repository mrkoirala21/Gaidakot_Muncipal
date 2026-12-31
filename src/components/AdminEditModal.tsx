import { useEffect, useState } from 'react';
import {
  X,
  Plus,
  Trash2,
  RotateCcw,
  Download,
  Save,
  AlertCircle,
  Upload,
  User,
  CloudUpload,
  LogIn,
  LogOut,
  KeyRound,
} from 'lucide-react';
import type { User as FirebaseUser } from 'firebase/auth';
import type {
  BadapatraData,
  CriticalServiceItem,
  DepartmentId,
  DoctorDutyStatus,
  DoctorOnDutyItem,
  InsuranceStepItem,
  Language,
  NoticeItem,
  OfficialProfile,
  ServiceItem,
} from '../types/badapatra';
import { validateServiceItem } from '../utils/charter';
import { isValidPinFormat, saveNewPin } from '../utils/pin';

interface AdminEditModalProps {
  isOpen: boolean;
  data: BadapatraData;
  initialDepartmentId: DepartmentId;
  language: Language;
  authUser: FirebaseUser | null;
  isAdminAuthorized: boolean;
  isPublishing: boolean;
  onSignIn: () => Promise<void>;
  onSignOut: () => Promise<void>;
  onPublishLive: (nextData: BadapatraData) => Promise<void>;
  onClose: () => void;
  onSave: (nextData: BadapatraData) => void;
  onResetDefaults: () => void;
}

type ModalTab = 'services' | 'doctors' | 'officials' | 'guide' | 'notices' | 'hospital';

export function AdminEditModal({
  isOpen,
  data,
  initialDepartmentId,
  language,
  authUser,
  isAdminAuthorized,
  isPublishing,
  onSignIn,
  onSignOut,
  onPublishLive,
  onClose,
  onSave,
  onResetDefaults,
}: AdminEditModalProps) {
  const [activeTab, setActiveTab] = useState<ModalTab>('services');
  const [draft, setDraft] = useState<BadapatraData>(() => structuredClone(data));
  const [selectedDeptId, setSelectedDeptId] =
    useState<DepartmentId>(initialDepartmentId);
  const [editingServiceId, setEditingServiceId] = useState<string | null>(null);
  const [validationError, setValidationError] = useState<string | null>(null);
  const [newPin, setNewPin] = useState('');
  const [pinSavedMsg, setPinSavedMsg] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen) {
      setDraft(structuredClone(data));
      setSelectedDeptId(initialDepartmentId);
      setEditingServiceId(null);
      setValidationError(null);
      setNewPin('');
      setPinSavedMsg(null);
    }
  }, [isOpen, data, initialDepartmentId]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const selectedDept = draft.departments.find((d) => d.id === selectedDeptId)!;

  const updateServiceField = (
    serviceId: string,
    updater: (s: ServiceItem) => ServiceItem
  ) => {
    setValidationError(null);
    setDraft((prev) => ({
      ...prev,
      departments: prev.departments.map((dept) =>
        dept.id === selectedDeptId
          ? {
              ...dept,
              services: dept.services.map((s) =>
                s.id === serviceId ? updater(s) : s
              ),
            }
          : dept
      ),
    }));
  };

  const handleAddService = () => {
    const newId = `${selectedDeptId}-custom-${Date.now()}`;
    const newService: ServiceItem = {
      id: newId,
      code: `${selectedDept.shortLabel}-${String(selectedDept.services.length + 1).padStart(2, '0')}`,
      name: { ne: '', en: '' },
      documents: {
        ne: 'चिकित्सकको पुर्जा, बिल रसिद; बिमा कार्ड (भएमा)',
        en: "Doctor's slip, receipt; Health Insurance card (if any)",
      },
      turnaroundTime: { ne: '३० मिनेट', en: '30 mins' },
      room: { ne: 'कोठा १०१', en: 'Room 101' },
      responsibleUnit: {
        ne: selectedDept.headOfficer.ne,
        en: selectedDept.headOfficer.en,
      },
      contact: selectedDept.headContact,
    };

    setDraft((prev) => ({
      ...prev,
      departments: prev.departments.map((dept) =>
        dept.id === selectedDeptId
          ? { ...dept, services: [...dept.services, newService] }
          : dept
      ),
    }));
    setEditingServiceId(newId);
    setValidationError(null);
  };

  const handleDeleteService = (serviceId: string) => {
    setDraft((prev) => ({
      ...prev,
      departments: prev.departments.map((dept) =>
        dept.id === selectedDeptId
          ? { ...dept, services: dept.services.filter((s) => s.id !== serviceId) }
          : dept
      ),
    }));
    if (editingServiceId === serviceId) setEditingServiceId(null);
  };

  const handleAddNotice = () => {
    const newNotice: NoticeItem = {
      id: `notice-${Date.now()}`,
      category: 'general',
      text: { ne: '', en: '' },
    };
    setDraft((prev) => ({
      ...prev,
      notices: [...prev.notices, newNotice],
    }));
  };

  const handleUpdateNotice = (
    noticeId: string,
    field: 'ne' | 'en',
    value: string
  ) => {
    setValidationError(null);
    setDraft((prev) => ({
      ...prev,
      notices: prev.notices.map((n) =>
        n.id === noticeId ? { ...n, text: { ...n.text, [field]: value } } : n
      ),
    }));
  };

  const handleDeleteNotice = (noticeId: string) => {
    setDraft((prev) => ({
      ...prev,
      notices: prev.notices.filter((n) => n.id !== noticeId),
    }));
  };

  const updateOfficialField = (
    officialId: string,
    updater: (o: OfficialProfile) => OfficialProfile
  ) => {
    setValidationError(null);
    setDraft((prev) => ({
      ...prev,
      officials: prev.officials.map((o) =>
        o.id === officialId ? updater(o) : o
      ),
    }));
  };

  const handleOfficialPhotoUpload = (officialId: string, file?: File) => {
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setValidationError(
        language === 'ne'
          ? 'कृपया फोटो फाइल (JPG, PNG, WebP) मात्र छान्नुहोस्।'
          : 'Please select a valid image file (JPG, PNG, WebP).'
      );
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result !== 'string') return;
      // Resize portrait to compact 200x200 JPEG so Firestore sync stays lightweight
      const img = new Image();
      img.onload = () => {
        const size = 200;
        const canvas = document.createElement('canvas');
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;
        const minSide = Math.min(img.width, img.height);
        const sx = (img.width - minSide) / 2;
        const sy = Math.max(0, (img.height - minSide) * 0.15);
        ctx.drawImage(img, sx, sy, minSide, minSide, 0, 0, size, size);
        const compressed = canvas.toDataURL('image/jpeg', 0.8);
        updateOfficialField(officialId, (o) => ({
          ...o,
          photo: compressed,
        }));
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  };

  const updateCriticalField = (
    id: string,
    updater: (c: CriticalServiceItem) => CriticalServiceItem
  ) => {
    setValidationError(null);
    setDraft((prev) => ({
      ...prev,
      criticalServices: prev.criticalServices.map((c) =>
        c.id === id ? updater(c) : c
      ),
    }));
  };

  const updateInsuranceStepField = (
    id: string,
    updater: (s: InsuranceStepItem) => InsuranceStepItem
  ) => {
    setValidationError(null);
    setDraft((prev) => ({
      ...prev,
      insuranceSteps: prev.insuranceSteps.map((s) =>
        s.id === id ? updater(s) : s
      ),
    }));
  };

  const handleAddDoctor = () => {
    const newDoctor: DoctorOnDutyItem = {
      id: `doc-${Date.now()}`,
      name: { ne: '', en: '' },
      specialty: { ne: 'सामान्य चिकित्सा (OPD)', en: 'General Medicine (OPD)' },
      room: { ne: 'कोठा १०२', en: 'Room 102' },
      shift: { ne: '०९:००–१५:००', en: '09:00–15:00' },
      status: 'available',
    };
    setDraft((prev) => ({
      ...prev,
      doctorsOnDuty: [...(prev.doctorsOnDuty || []), newDoctor],
    }));
  };

  const updateDoctorField = (
    id: string,
    updater: (d: DoctorOnDutyItem) => DoctorOnDutyItem
  ) => {
    setValidationError(null);
    setDraft((prev) => ({
      ...prev,
      doctorsOnDuty: (prev.doctorsOnDuty || []).map((d) =>
        d.id === id ? updater(d) : d
      ),
    }));
  };

  const handleDeleteDoctor = (id: string) => {
    setDraft((prev) => ({
      ...prev,
      doctorsOnDuty: (prev.doctorsOnDuty || []).filter((d) => d.id !== id),
    }));
  };

  const handleUpdateStaffPin = async () => {
    if (!isValidPinFormat(newPin)) {
      setValidationError(
        language === 'ne'
          ? 'नयाँ पिन ४ देखि ६ अङ्कको हुनुपर्दछ।'
          : 'New staff PIN must be 4 to 6 digits.'
      );
      return;
    }
    await saveNewPin(newPin);
    setNewPin('');
    setValidationError(null);
    setPinSavedMsg(
      language === 'ne'
        ? 'कर्मचारी पिन सफलतापूर्वक परिवर्तन गरियो।'
        : 'Staff PIN updated for this device.'
    );
  };

  const handleExportJson = () => {
    const blob = new Blob([JSON.stringify(draft, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'badapatraData.json';
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  };

  const validateDraft = (): boolean => {
    for (const dept of draft.departments) {
      for (const s of dept.services) {
        const check = validateServiceItem(s);
        if (!check.valid) {
          setActiveTab('services');
          setSelectedDeptId(dept.id);
          setEditingServiceId(s.id);
          setValidationError(Object.values(check.errors)[0]);
          return false;
        }
      }
    }

    const emptyOfficial = draft.officials.find(
      (o) =>
        (!o.name.ne.trim() && !o.name.en.trim()) ||
        (!o.role.ne.trim() && !o.role.en.trim())
    );
    if (emptyOfficial) {
      setActiveTab('officials');
      setValidationError(
        language === 'ne'
          ? 'प्रत्येक पदाधिकारीको पद र नाम अनिवार्य छ।'
          : 'Each official must have a role and name.'
      );
      return false;
    }

    const emptyDoctor = (draft.doctorsOnDuty || []).find(
      (d) => !d.name.ne.trim() && !d.name.en.trim()
    );
    if (emptyDoctor) {
      setActiveTab('doctors');
      setValidationError(
        language === 'ne'
          ? 'प्रत्येक चिकित्सकको नाम अनिवार्य छ वा सूचीबाट हटाउनुहोस्।'
          : 'Each doctor on duty must have a name or be removed.'
      );
      return false;
    }

    const emptyNotice = draft.notices.find(
      (n) => !n.text.ne.trim() && !n.text.en.trim()
    );
    if (emptyNotice) {
      setActiveTab('notices');
      setValidationError(
        language === 'ne'
          ? 'खाली सूचना सेभ गर्न मिल्दैन। कृपया सूचना लेख्नुहोस् वा हटाउनुहोस्।'
          : 'Empty notice cannot be saved. Please enter text or delete it.'
      );
      return false;
    }

    if (
      !Number.isFinite(draft.hospital.autoCycleSeconds) ||
      draft.hospital.autoCycleSeconds < 5 ||
      draft.hospital.autoCycleSeconds > 120
    ) {
      setActiveTab('hospital');
      setValidationError(
        language === 'ne'
          ? 'किओस्क चक्र समय ५ देखि १२० सेकेन्ड बीच हुनुपर्दछ।'
          : 'Auto-cycle interval must be between 5 and 120 seconds.'
      );
      return false;
    }
    return true;
  };

  const handleSave = () => {
    if (!validateDraft()) return;
    onSave(draft);
    onClose();
  };

  const handlePublish = async () => {
    if (!validateDraft()) return;
    try {
      await onPublishLive(draft);
      onClose();
    } catch (error) {
      setValidationError(
        error instanceof Error ? error.message : String(error)
      );
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0F172A]/60 p-3 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="admin-modal-title"
    >
      <div className="flex flex-col w-full max-w-4xl max-h-[90vh] rounded-md bg-white shadow-2xl border border-[#D8DFE7] overflow-hidden">
        {/* Modal Header */}
        <div className="flex items-center justify-between gap-4 bg-[#0C2340] border-b-2 border-[#C9A24B] text-white px-5 py-3.5 shrink-0">
          <div>
            <h2 id="admin-modal-title" className="text-lg font-bold tracking-[-0.01em]">
              {language === 'ne'
                ? 'नागरिक बडापत्र अद्यावधिक (Admin Edit)'
                : 'Update Citizen Charter (Admin Edit)'}
            </h2>
            <p className="text-xs text-[#C5D1DF] mt-0.5">
              {language === 'ne'
                ? 'परिवर्तनहरू यही ब्राउजरमा सेभ गर्नुहोस् वा गुगल साइन इन गरी सबै टिभीहरूमा लाइव प्रकाशित गर्नुहोस्।'
                : 'Save changes locally as preview, or sign in with Google to publish live across all lobby TVs.'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={language === 'ne' ? 'बन्द गर्नुहोस्' : 'Close dialog'}
            className="rounded-[4px] p-1.5 text-white/80 hover:bg-white/15 hover:text-white cursor-pointer"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        {/* Live Cloud Sync Sign-In Bar */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#D8DFE7] bg-[#F4F6F9] px-5 py-2 shrink-0 text-xs">
          {authUser ? (
            <>
              <div className="text-[#0F1C2E]">
                <span className="font-semibold text-[#0C2340]">
                  {authUser.email}
                </span>{' '}
                ·{' '}
                {isAdminAuthorized ? (
                  <span className="font-semibold text-[#1F6F50]">
                    {language === 'ne'
                      ? 'लाइभ प्रकाशन अनुमति प्राप्त'
                      : 'Authorized to publish live'}
                  </span>
                ) : (
                  <span className="font-semibold text-[#9E2A2B]">
                    {language === 'ne'
                      ? 'प्रकाशन अनुमति छैन (स्थानीय सेभ मात्र)'
                      : 'View-only account (local save only)'}
                  </span>
                )}
              </div>
              <button
                type="button"
                onClick={() => void onSignOut()}
                className="inline-flex items-center gap-1 rounded-[4px] border border-[#D8DFE7] bg-white px-2.5 py-1 font-semibold text-[#334155] hover:bg-[#F3F5F7] cursor-pointer"
              >
                <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{language === 'ne' ? 'साइन आउट' : 'Sign Out'}</span>
              </button>
            </>
          ) : (
            <>
              <span className="text-[#4A5568]">
                {language === 'ne'
                  ? 'सबै टिभी र फोनमा तुरुन्त अद्यावधिक गर्न गुगल खाताबाट साइन इन गर्नुहोस्।'
                  : 'Sign in with an authorized Google account to sync changes live to all TVs.'}
              </span>
              <button
                type="button"
                onClick={() => void onSignIn()}
                className="inline-flex items-center gap-1.5 rounded-[4px] bg-[#0C2340] px-3 py-1 font-semibold text-white hover:bg-[#091A30] cursor-pointer"
              >
                <LogIn className="h-3.5 w-3.5" aria-hidden="true" />
                <span>
                  {language === 'ne' ? 'गुगल साइन इन' : 'Sign In with Google'}
                </span>
              </button>
            </>
          )}
        </div>

        {/* Underlined Architectural Section Tabs */}
        <div className="flex items-center gap-5 border-b border-[#D8DFE7] bg-white px-5 shrink-0 overflow-x-auto">
          {(
            [
              {
                id: 'services',
                ne: 'सेवाहरू',
                en: 'Services',
              },
              {
                id: 'doctors',
                ne: 'चिकित्सकहरू',
                en: 'Doctors',
              },
              {
                id: 'officials',
                ne: 'पदाधिकारीहरू',
                en: 'Officials',
              },
              {
                id: 'guide',
                ne: 'आकस्मिक / बिमा',
                en: '24/7 & Insurance',
              },
              {
                id: 'notices',
                ne: 'सूचना पट्टी',
                en: 'Notices',
              },
              {
                id: 'hospital',
                ne: 'अस्पताल / पिन',
                en: 'Hospital & PIN',
              },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => {
                setActiveTab(tab.id);
                setValidationError(null);
              }}
              className={`-mb-px border-b-2 py-2.5 text-xs sm:text-sm font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                activeTab === tab.id
                  ? 'border-[#0C2340] text-[#0C2340]'
                  : 'border-transparent text-[#64748B] hover:text-[#0C2340]'
              }`}
            >
              {language === 'ne' ? tab.ne : tab.en}
            </button>
          ))}
        </div>

        {/* Validation Banner */}
        {validationError && (
          <div
            role="alert"
            className="flex items-center gap-2 bg-[#FEF2F2] border-b border-[#FECACA] px-5 py-2.5 text-sm font-semibold text-[#991B1B] shrink-0"
          >
            <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{validationError}</span>
          </div>
        )}

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-5">
          {activeTab === 'services' && (
            <>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-1.5">
                  {draft.departments.map((dept) => (
                    <button
                      key={dept.id}
                      type="button"
                      onClick={() => {
                        setSelectedDeptId(dept.id);
                        setEditingServiceId(null);
                      }}
                      className={`rounded-[4px] border px-3 py-1.5 text-xs sm:text-sm font-semibold transition-colors cursor-pointer ${
                        selectedDeptId === dept.id
                          ? 'border-[#0C2340] bg-[#EFF3F8] text-[#0C2340]'
                          : 'border-[#CBD5E1] bg-white text-[#475569] hover:bg-[#F7F9FB]'
                      }`}
                    >
                      {dept.shortLabel} ({dept.services.length})
                    </button>
                  ))}
                </div>

                <button
                  type="button"
                  onClick={handleAddService}
                  className="inline-flex items-center gap-1.5 rounded-[4px] bg-[#1F6F50] px-3 py-1.5 text-xs sm:text-sm font-semibold text-white hover:bg-[#18583F] cursor-pointer"
                >
                  <Plus className="h-4 w-4" aria-hidden="true" />
                  <span>
                    {language === 'ne' ? 'नयाँ सेवा थप्नुहोस्' : 'Add Service'}
                  </span>
                </button>
              </div>

              <div className="space-y-3">
                {selectedDept.services.map((service) => {
                  const isExpanded = editingServiceId === service.id;
                  return (
                    <div
                      key={service.id}
                      className="rounded-[4px] border border-[#CBD5E1] bg-white overflow-hidden"
                    >
                      <div className="flex items-center justify-between gap-3 px-4 py-3 bg-[#F7F9FB]">
                        <button
                          type="button"
                          onClick={() =>
                            setEditingServiceId(isExpanded ? null : service.id)
                          }
                          className="flex-1 text-left min-w-0 cursor-pointer"
                        >
                          <div className="text-sm font-bold text-[#0F172A] truncate">
                            {service.name.ne || service.name.en || '(नयाँ सेवा)'}
                          </div>
                          <div className="text-xs text-[#64748B] truncate tabular-nums">
                            {service.room.ne} · {service.turnaroundTime.ne}
                          </div>
                        </button>
                        <div className="flex items-center gap-2 shrink-0">
                          <button
                            type="button"
                            onClick={() =>
                              setEditingServiceId(isExpanded ? null : service.id)
                            }
                            className="rounded-md border border-[#CBD5E1] bg-white px-2.5 py-1 text-xs font-semibold text-[#0C2340] hover:bg-[#EFF3F8] cursor-pointer"
                          >
                            {isExpanded
                              ? language === 'ne'
                                ? 'बन्द'
                                : 'Close'
                              : language === 'ne'
                              ? 'सम्पादन'
                              : 'Edit'}
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteService(service.id)}
                            aria-label={`Delete ${service.name.en || service.name.ne}`}
                            className="rounded-md p-1.5 text-[#9E2A2B] hover:bg-[#FEE2E2] cursor-pointer"
                          >
                            <Trash2 className="h-4 w-4" aria-hidden="true" />
                          </button>
                        </div>
                      </div>

                      {isExpanded && (
                        <div className="p-4 border-t border-[#D8DFE7] grid grid-cols-1 sm:grid-cols-2 gap-3.5 text-sm">
                          <label className="block">
                            <span className="text-xs font-semibold text-[#334155]">
                              सेवाको नाम (नेपाली)
                            </span>
                            <input
                              type="text"
                              value={service.name.ne}
                              onChange={(e) =>
                                updateServiceField(service.id, (s) => ({
                                  ...s,
                                  name: { ...s.name, ne: e.target.value },
                                }))
                              }
                              className="mt-1 w-full rounded-[4px] border border-[#CBD5E1] px-3 py-2 text-sm focus:border-[#0C2340] focus:outline-none"
                            />
                          </label>

                          <label className="block">
                            <span className="text-xs font-semibold text-[#334155]">
                              Service Name (English)
                            </span>
                            <input
                              type="text"
                              value={service.name.en}
                              onChange={(e) =>
                                updateServiceField(service.id, (s) => ({
                                  ...s,
                                  name: { ...s.name, en: e.target.value },
                                }))
                              }
                              className="mt-1 w-full rounded-[4px] border border-[#CBD5E1] px-3 py-2 text-sm focus:border-[#0C2340] focus:outline-none"
                            />
                          </label>

                          <label className="block">
                            <span className="text-xs font-semibold text-[#334155]">
                              कोठा नं. / स्थान (नेपाली)
                            </span>
                            <input
                              type="text"
                              value={service.room.ne}
                              onChange={(e) =>
                                updateServiceField(service.id, (s) => ({
                                  ...s,
                                  room: { ...s.room, ne: e.target.value },
                                }))
                              }
                              className="mt-1 w-full rounded-[4px] border border-[#CBD5E1] px-3 py-2 text-sm focus:border-[#0C2340] focus:outline-none"
                            />
                          </label>

                          <label className="block">
                            <span className="text-xs font-semibold text-[#334155]">
                              Room No. / Floor (English)
                            </span>
                            <input
                              type="text"
                              value={service.room.en}
                              onChange={(e) =>
                                updateServiceField(service.id, (s) => ({
                                  ...s,
                                  room: { ...s.room, en: e.target.value },
                                }))
                              }
                              className="mt-1 w-full rounded-[4px] border border-[#CBD5E1] px-3 py-2 text-sm focus:border-[#0C2340] focus:outline-none"
                            />
                          </label>

                          <label className="block">
                            <span className="text-xs font-semibold text-[#334155]">
                              लाग्ने समय (नेपाली)
                            </span>
                            <input
                              type="text"
                              value={service.turnaroundTime.ne}
                              onChange={(e) =>
                                updateServiceField(service.id, (s) => ({
                                  ...s,
                                  turnaroundTime: {
                                    ...s.turnaroundTime,
                                    ne: e.target.value,
                                  },
                                }))
                              }
                              className="mt-1 w-full rounded-[4px] border border-[#CBD5E1] px-3 py-2 text-sm focus:border-[#0C2340] focus:outline-none"
                            />
                          </label>

                          <label className="block">
                            <span className="text-xs font-semibold text-[#334155]">
                              Turnaround Time (English)
                            </span>
                            <input
                              type="text"
                              value={service.turnaroundTime.en}
                              onChange={(e) =>
                                updateServiceField(service.id, (s) => ({
                                  ...s,
                                  turnaroundTime: {
                                    ...s.turnaroundTime,
                                    en: e.target.value,
                                  },
                                }))
                              }
                              className="mt-1 w-full rounded-[4px] border border-[#CBD5E1] px-3 py-2 text-sm focus:border-[#0C2340] focus:outline-none"
                            />
                          </label>

                          <label className="block">
                            <span className="text-xs font-semibold text-[#334155]">
                              आवश्यक कागजातहरू (नेपाली)
                            </span>
                            <input
                              type="text"
                              value={service.documents.ne}
                              onChange={(e) =>
                                updateServiceField(service.id, (s) => ({
                                  ...s,
                                  documents: { ...s.documents, ne: e.target.value },
                                }))
                              }
                              className="mt-1 w-full rounded-[4px] border border-[#CBD5E1] px-3 py-2 text-sm focus:border-[#0C2340] focus:outline-none"
                            />
                          </label>

                          <label className="block">
                            <span className="text-xs font-semibold text-[#334155]">
                              Required Documents (English)
                            </span>
                            <input
                              type="text"
                              value={service.documents.en}
                              onChange={(e) =>
                                updateServiceField(service.id, (s) => ({
                                  ...s,
                                  documents: { ...s.documents, en: e.target.value },
                                }))
                              }
                              className="mt-1 w-full rounded-[4px] border border-[#CBD5E1] px-3 py-2 text-sm focus:border-[#0C2340] focus:outline-none"
                            />
                          </label>

                          <label className="block">
                            <span className="text-xs font-semibold text-[#334155]">
                              जिम्मेवार शाखा / अधिकारी (नेपाली)
                            </span>
                            <input
                              type="text"
                              value={service.responsibleUnit.ne}
                              onChange={(e) =>
                                updateServiceField(service.id, (s) => ({
                                  ...s,
                                  responsibleUnit: {
                                    ...s.responsibleUnit,
                                    ne: e.target.value,
                                  },
                                }))
                              }
                              className="mt-1 w-full rounded-[4px] border border-[#CBD5E1] px-3 py-2 text-sm focus:border-[#0C2340] focus:outline-none"
                            />
                          </label>

                          <label className="block">
                            <span className="text-xs font-semibold text-[#334155]">
                              Responsible Unit / Officer (English)
                            </span>
                            <input
                              type="text"
                              value={service.responsibleUnit.en}
                              onChange={(e) =>
                                updateServiceField(service.id, (s) => ({
                                  ...s,
                                  responsibleUnit: {
                                    ...s.responsibleUnit,
                                    en: e.target.value,
                                  },
                                }))
                              }
                              className="mt-1 w-full rounded-[4px] border border-[#CBD5E1] px-3 py-2 text-sm focus:border-[#0C2340] focus:outline-none"
                            />
                          </label>

                          <label className="block">
                            <span className="text-xs font-semibold text-[#334155]">
                              सम्पर्क नं. (Phone)
                            </span>
                            <input
                              type="text"
                              value={service.contact}
                              onChange={(e) =>
                                updateServiceField(service.id, (s) => ({
                                  ...s,
                                  contact: e.target.value,
                                }))
                              }
                              className="mt-1 w-full rounded-[4px] border border-[#CBD5E1] px-3 py-2 text-sm tabular-nums focus:border-[#0C2340] focus:outline-none"
                            />
                          </label>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </>
          )}

          {activeTab === 'doctors' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between gap-3">
                <p className="text-sm text-[#4A5568]">
                  {language === 'ne'
                    ? 'आज कार्यरत चिकित्सकहरूको नाम, विशेषज्ञता, कोठा, सिफ्ट र अवस्था अद्यावधिक गर्नुहोस्।'
                    : 'Manage the daily on-duty doctors roster shown on the lobby display.'}
                </p>
                <button
                  type="button"
                  onClick={handleAddDoctor}
                  className="inline-flex items-center gap-1.5 rounded-[4px] bg-[#1F6F50] px-3 py-1.5 text-xs sm:text-sm font-semibold text-white hover:bg-[#18583F] shrink-0 cursor-pointer"
                >
                  <Plus className="h-4 w-4" aria-hidden="true" />
                  <span>{language === 'ne' ? 'चिकित्सक थप्नुहोस्' : 'Add Doctor'}</span>
                </button>
              </div>

              {(draft.doctorsOnDuty || []).map((doc, idx) => (
                <div
                  key={doc.id}
                  className="rounded-[4px] border border-[#D8DFE7] bg-[#F7F9FB] p-4 space-y-3"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-[#0C2340]">
                      {language === 'ne' ? `चिकित्सक #${idx + 1}` : `Doctor #${idx + 1}`}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleDeleteDoctor(doc.id)}
                      aria-label={`Delete doctor ${idx + 1}`}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-[#9E2A2B] hover:underline cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{language === 'ne' ? 'हटाउनुहोस्' : 'Remove'}</span>
                    </button>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
                    <label className="block">
                      <span className="text-xs font-semibold text-[#334155]">नाम (नेपाली)</span>
                      <input
                        type="text"
                        value={doc.name.ne}
                        onChange={(e) =>
                          updateDoctorField(doc.id, (d) => ({
                            ...d,
                            name: { ...d.name, ne: e.target.value },
                          }))
                        }
                        className="mt-1 w-full rounded-[4px] border border-[#CBD5E1] bg-white px-3 py-1.5 text-sm focus:border-[#0C2340] focus:outline-none"
                      />
                    </label>
                    <label className="block">
                      <span className="text-xs font-semibold text-[#334155]">Name (English)</span>
                      <input
                        type="text"
                        value={doc.name.en}
                        onChange={(e) =>
                          updateDoctorField(doc.id, (d) => ({
                            ...d,
                            name: { ...d.name, en: e.target.value },
                          }))
                        }
                        className="mt-1 w-full rounded-[4px] border border-[#CBD5E1] bg-white px-3 py-1.5 text-sm focus:border-[#0C2340] focus:outline-none"
                      />
                    </label>
                    <label className="block">
                      <span className="text-xs font-semibold text-[#334155]">विशेषज्ञता (नेपाली)</span>
                      <input
                        type="text"
                        value={doc.specialty.ne}
                        onChange={(e) =>
                          updateDoctorField(doc.id, (d) => ({
                            ...d,
                            specialty: { ...d.specialty, ne: e.target.value },
                          }))
                        }
                        className="mt-1 w-full rounded-[4px] border border-[#CBD5E1] bg-white px-3 py-1.5 text-sm focus:border-[#0C2340] focus:outline-none"
                      />
                    </label>
                    <label className="block">
                      <span className="text-xs font-semibold text-[#334155]">Specialty (English)</span>
                      <input
                        type="text"
                        value={doc.specialty.en}
                        onChange={(e) =>
                          updateDoctorField(doc.id, (d) => ({
                            ...d,
                            specialty: { ...d.specialty, en: e.target.value },
                          }))
                        }
                        className="mt-1 w-full rounded-[4px] border border-[#CBD5E1] bg-white px-3 py-1.5 text-sm focus:border-[#0C2340] focus:outline-none"
                      />
                    </label>
                    <label className="block">
                      <span className="text-xs font-semibold text-[#334155]">कोठा (नेपाली)</span>
                      <input
                        type="text"
                        value={doc.room.ne}
                        onChange={(e) =>
                          updateDoctorField(doc.id, (d) => ({
                            ...d,
                            room: { ...d.room, ne: e.target.value },
                          }))
                        }
                        className="mt-1 w-full rounded-[4px] border border-[#CBD5E1] bg-white px-3 py-1.5 text-sm focus:border-[#0C2340] focus:outline-none"
                      />
                    </label>
                    <label className="block">
                      <span className="text-xs font-semibold text-[#334155]">Room (English)</span>
                      <input
                        type="text"
                        value={doc.room.en}
                        onChange={(e) =>
                          updateDoctorField(doc.id, (d) => ({
                            ...d,
                            room: { ...d.room, en: e.target.value },
                          }))
                        }
                        className="mt-1 w-full rounded-[4px] border border-[#CBD5E1] bg-white px-3 py-1.5 text-sm focus:border-[#0C2340] focus:outline-none"
                      />
                    </label>
                    <label className="block">
                      <span className="text-xs font-semibold text-[#334155]">सिफ्ट समय (नेपाली / EN)</span>
                      <div className="mt-1 grid grid-cols-2 gap-2">
                        <input
                          type="text"
                          value={doc.shift.ne}
                          onChange={(e) =>
                            updateDoctorField(doc.id, (d) => ({
                              ...d,
                              shift: { ...d.shift, ne: e.target.value },
                            }))
                          }
                          placeholder="०९:००–१५:००"
                          className="w-full rounded-[4px] border border-[#CBD5E1] bg-white px-2.5 py-1.5 text-sm focus:border-[#0C2340] focus:outline-none"
                        />
                        <input
                          type="text"
                          value={doc.shift.en}
                          onChange={(e) =>
                            updateDoctorField(doc.id, (d) => ({
                              ...d,
                              shift: { ...d.shift, en: e.target.value },
                            }))
                          }
                          placeholder="09:00–15:00"
                          className="w-full rounded-[4px] border border-[#CBD5E1] bg-white px-2.5 py-1.5 text-sm tabular-nums focus:border-[#0C2340] focus:outline-none"
                        />
                      </div>
                    </label>
                    <label className="block">
                      <span className="text-xs font-semibold text-[#334155]">
                        अवस्था (Status)
                      </span>
                      <select
                        value={doc.status}
                        onChange={(e) =>
                          updateDoctorField(doc.id, (d) => ({
                            ...d,
                            status: e.target.value as DoctorDutyStatus,
                          }))
                        }
                        className="mt-1 w-full rounded-[4px] border border-[#CBD5E1] bg-white px-3 py-1.5 text-sm focus:border-[#0C2340] focus:outline-none"
                      >
                        <option value="available">
                          {language === 'ne' ? 'उपस्थित (On Duty)' : 'On Duty (Available)'}
                        </option>
                        <option value="break">
                          {language === 'ne' ? 'ब्रेक (Break)' : 'On Break'}
                        </option>
                        <option value="off">
                          {language === 'ne' ? 'बिदामा (Off Duty)' : 'Off Duty'}
                        </option>
                      </select>
                    </label>
                  </div>
                </div>
              ))}
            </div>
          )}

          {activeTab === 'officials' && (
            <div className="space-y-4">
              <p className="text-sm text-[#475569]">
                {language === 'ne'
                  ? 'मेडिकल सुपरिटेन्डेन्ट, सूचना अधिकारी र गुनासो सुन्ने अधिकारीको नाम, सम्पर्क नम्बर र फोटो अद्यावधिक गर्नुहोस्।'
                  : 'Update the name, phone number, and portrait photo for the Medical Superintendent, Information Officer, and Grievance Hearing Officer.'}
              </p>

              {draft.officials.map((official) => (
                <div
                  key={official.id}
                  className="rounded-[4px] border border-[#CBD5E1] bg-[#F7F9FB] p-4 space-y-4"
                >
                  <div className="flex flex-col sm:flex-row sm:items-center gap-4">
                    {official.photo ? (
                      <div className="h-20 w-20 shrink-0 overflow-hidden rounded-[4px] border border-[#CBD5E1] bg-white">
                        <img
                          src={official.photo}
                          alt={
                            language === 'ne'
                              ? official.name.ne || official.role.ne
                              : official.name.en || official.role.en
                          }
                          referrerPolicy="no-referrer"
                          className="h-full w-full object-cover object-top scale-[1.45] origin-[50%_14%]"
                        />
                      </div>
                    ) : (
                      <div
                        className="flex h-20 w-20 shrink-0 items-center justify-center rounded-[4px] border border-[#CBD5E1] bg-[#EFF3F8] text-[#0C2340]"
                        aria-hidden="true"
                      >
                        <User className="h-8 w-8" />
                      </div>
                    )}

                    <div className="flex-1 min-w-0 space-y-2">
                      <div className="text-sm font-bold text-[#0C2340]">
                        {language === 'ne' ? official.role.ne : official.role.en}
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        <label className="inline-flex items-center gap-1.5 rounded-[4px] border border-[#CBD5E1] bg-white px-3 py-1.5 text-xs font-semibold text-[#0C2340] hover:bg-[#EFF3F8] cursor-pointer">
                          <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>
                            {language === 'ne' ? 'फोटो अपलोड' : 'Upload Photo'}
                          </span>
                          <input
                            type="file"
                            accept="image/*"
                            className="sr-only"
                            onChange={(e) => {
                              handleOfficialPhotoUpload(
                                official.id,
                                e.target.files?.[0]
                              );
                              e.target.value = '';
                            }}
                          />
                        </label>
                        {official.photo && (
                          <button
                            type="button"
                            onClick={() =>
                              updateOfficialField(official.id, (o) => ({
                                ...o,
                                photo: '',
                              }))
                            }
                            className="text-xs font-semibold text-[#9E2A2B] hover:underline cursor-pointer"
                          >
                            {language === 'ne' ? 'फोटो हटाउनुहोस्' : 'Remove Photo'}
                          </button>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 text-sm">
                    <label className="block">
                      <span className="text-xs font-semibold text-[#334155]">
                        पद (नेपाली)
                      </span>
                      <input
                        type="text"
                        value={official.role.ne}
                        onChange={(e) =>
                          updateOfficialField(official.id, (o) => ({
                            ...o,
                            role: { ...o.role, ne: e.target.value },
                          }))
                        }
                        className="mt-1 w-full rounded-[4px] border border-[#CBD5E1] bg-white px-3 py-2 text-sm focus:border-[#0C2340] focus:outline-none"
                      />
                    </label>

                    <label className="block">
                      <span className="text-xs font-semibold text-[#334155]">
                        Role (English)
                      </span>
                      <input
                        type="text"
                        value={official.role.en}
                        onChange={(e) =>
                          updateOfficialField(official.id, (o) => ({
                            ...o,
                            role: { ...o.role, en: e.target.value },
                          }))
                        }
                        className="mt-1 w-full rounded-[4px] border border-[#CBD5E1] bg-white px-3 py-2 text-sm focus:border-[#0C2340] focus:outline-none"
                      />
                    </label>

                    <label className="block">
                      <span className="text-xs font-semibold text-[#334155]">
                        नाम (नेपाली)
                      </span>
                      <input
                        type="text"
                        value={official.name.ne}
                        onChange={(e) =>
                          updateOfficialField(official.id, (o) => ({
                            ...o,
                            name: { ...o.name, ne: e.target.value },
                          }))
                        }
                        className="mt-1 w-full rounded-[4px] border border-[#CBD5E1] bg-white px-3 py-2 text-sm focus:border-[#0C2340] focus:outline-none"
                      />
                    </label>

                    <label className="block">
                      <span className="text-xs font-semibold text-[#334155]">
                        Name (English)
                      </span>
                      <input
                        type="text"
                        value={official.name.en}
                        onChange={(e) =>
                          updateOfficialField(official.id, (o) => ({
                            ...o,
                            name: { ...o.name, en: e.target.value },
                          }))
                        }
                        className="mt-1 w-full rounded-[4px] border border-[#CBD5E1] bg-white px-3 py-2 text-sm focus:border-[#0C2340] focus:outline-none"
                      />
                    </label>

                    <label className="block">
                      <span className="text-xs font-semibold text-[#334155]">
                        सम्पर्क नं. (नेपाली अङ्क)
                      </span>
                      <input
                        type="text"
                        value={official.phoneNe}
                        onChange={(e) =>
                          updateOfficialField(official.id, (o) => ({
                            ...o,
                            phoneNe: e.target.value,
                          }))
                        }
                        className="mt-1 w-full rounded-[4px] border border-[#CBD5E1] bg-white px-3 py-2 text-sm focus:border-[#0C2340] focus:outline-none"
                      />
                    </label>

                    <label className="block">
                      <span className="text-xs font-semibold text-[#334155]">
                        Phone Number (English)
                      </span>
                      <input
                        type="text"
                        value={official.phone}
                        onChange={(e) =>
                          updateOfficialField(official.id, (o) => ({
                            ...o,
                            phone: e.target.value,
                          }))
                        }
                        className="mt-1 w-full rounded-[4px] border border-[#CBD5E1] bg-white px-3 py-2 text-sm tabular-nums focus:border-[#0C2340] focus:outline-none"
                      />
                    </label>

                    <label className="block sm:col-span-2">
                      <span className="text-xs font-semibold text-[#334155]">
                        फोटो लिङ्क / URL (Photo Path)
                      </span>
                      <input
                        type="text"
                        value={official.photo}
                        onChange={(e) =>
                          updateOfficialField(official.id, (o) => ({
                            ...o,
                            photo: e.target.value,
                          }))
                        }
                        className="mt-1 w-full rounded-[4px] border border-[#CBD5E1] bg-white px-3 py-2 text-xs font-mono focus:border-[#0C2340] focus:outline-none"
                      />
                    </label>
                  </div>
                </div>
              ))}
            </div>
          )}

          {activeTab === 'guide' && (
            <div className="space-y-6">
              <div className="space-y-3">
                <h3 className="text-sm font-bold text-[#9E2A2B]">
                  {language === 'ne'
                    ? '२४ सै घण्टा अत्यावश्यक सेवा (Emergency, Ambulance, Pharmacy)'
                    : '24/7 Critical Services'}
                </h3>
                {draft.criticalServices.map((item) => (
                  <div
                    key={item.id}
                    className="rounded-[4px] border border-[#CBD5E1] bg-[#F7F9FB] p-3.5 grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm"
                  >
                    <label className="block">
                      <span className="text-xs font-semibold text-[#334155]">शीर्षक (नेपाली)</span>
                      <input
                        type="text"
                        value={item.title.ne}
                        onChange={(e) =>
                          updateCriticalField(item.id, (c) => ({
                            ...c,
                            title: { ...c.title, ne: e.target.value },
                          }))
                        }
                        className="mt-1 w-full rounded-[4px] border border-[#CBD5E1] bg-white px-3 py-1.5 text-sm focus:border-[#0C2340] focus:outline-none"
                      />
                    </label>
                    <label className="block">
                      <span className="text-xs font-semibold text-[#334155]">Title (English)</span>
                      <input
                        type="text"
                        value={item.title.en}
                        onChange={(e) =>
                          updateCriticalField(item.id, (c) => ({
                            ...c,
                            title: { ...c.title, en: e.target.value },
                          }))
                        }
                        className="mt-1 w-full rounded-[4px] border border-[#CBD5E1] bg-white px-3 py-1.5 text-sm focus:border-[#0C2340] focus:outline-none"
                      />
                    </label>
                    <label className="block">
                      <span className="text-xs font-semibold text-[#334155]">सम्पर्क (नेपाली अङ्क)</span>
                      <input
                        type="text"
                        value={item.phoneNe}
                        onChange={(e) =>
                          updateCriticalField(item.id, (c) => ({
                            ...c,
                            phoneNe: e.target.value,
                          }))
                        }
                        className="mt-1 w-full rounded-[4px] border border-[#CBD5E1] bg-white px-3 py-1.5 text-sm focus:border-[#0C2340] focus:outline-none"
                      />
                    </label>
                    <label className="block">
                      <span className="text-xs font-semibold text-[#334155]">Phone (English)</span>
                      <input
                        type="text"
                        value={item.phone}
                        onChange={(e) =>
                          updateCriticalField(item.id, (c) => ({
                            ...c,
                            phone: e.target.value,
                          }))
                        }
                        className="mt-1 w-full rounded-[4px] border border-[#CBD5E1] bg-white px-3 py-1.5 text-sm tabular-nums focus:border-[#0C2340] focus:outline-none"
                      />
                    </label>
                    <label className="block">
                      <span className="text-xs font-semibold text-[#334155]">स्थान (नेपाली)</span>
                      <input
                        type="text"
                        value={item.location.ne}
                        onChange={(e) =>
                          updateCriticalField(item.id, (c) => ({
                            ...c,
                            location: { ...c.location, ne: e.target.value },
                          }))
                        }
                        className="mt-1 w-full rounded-[4px] border border-[#CBD5E1] bg-white px-3 py-1.5 text-sm focus:border-[#0C2340] focus:outline-none"
                      />
                    </label>
                    <label className="block">
                      <span className="text-xs font-semibold text-[#334155]">Location (English)</span>
                      <input
                        type="text"
                        value={item.location.en}
                        onChange={(e) =>
                          updateCriticalField(item.id, (c) => ({
                            ...c,
                            location: { ...c.location, en: e.target.value },
                          }))
                        }
                        className="mt-1 w-full rounded-[4px] border border-[#CBD5E1] bg-white px-3 py-1.5 text-sm focus:border-[#0C2340] focus:outline-none"
                      />
                    </label>
                  </div>
                ))}
              </div>

              <div className="space-y-3">
                <h3 className="text-sm font-bold text-[#0C2340]">
                  {language === 'ne'
                    ? 'स्वास्थ्य बिमा तथा निःशुल्क सेवा प्रक्रिया (Steps)'
                    : 'Health Insurance & Free Service Steps'}
                </h3>
                {draft.insuranceSteps.map((st) => (
                  <div
                    key={st.id}
                    className="rounded-[4px] border border-[#CBD5E1] bg-[#F7F9FB] p-3.5 grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm"
                  >
                    <label className="block">
                      <span className="text-xs font-semibold text-[#334155]">
                        चरण {st.step} शीर्षक (नेपाली)
                      </span>
                      <input
                        type="text"
                        value={st.title.ne}
                        onChange={(e) =>
                          updateInsuranceStepField(st.id, (s) => ({
                            ...s,
                            title: { ...s.title, ne: e.target.value },
                          }))
                        }
                        className="mt-1 w-full rounded-[4px] border border-[#CBD5E1] bg-white px-3 py-1.5 text-sm focus:border-[#0C2340] focus:outline-none"
                      />
                    </label>
                    <label className="block">
                      <span className="text-xs font-semibold text-[#334155]">
                        Step {st.step} Title (English)
                      </span>
                      <input
                        type="text"
                        value={st.title.en}
                        onChange={(e) =>
                          updateInsuranceStepField(st.id, (s) => ({
                            ...s,
                            title: { ...s.title, en: e.target.value },
                          }))
                        }
                        className="mt-1 w-full rounded-[4px] border border-[#CBD5E1] bg-white px-3 py-1.5 text-sm focus:border-[#0C2340] focus:outline-none"
                      />
                    </label>
                    <label className="block">
                      <span className="text-xs font-semibold text-[#334155]">विवरण (नेपाली)</span>
                      <input
                        type="text"
                        value={st.description.ne}
                        onChange={(e) =>
                          updateInsuranceStepField(st.id, (s) => ({
                            ...s,
                            description: { ...s.description, ne: e.target.value },
                          }))
                        }
                        className="mt-1 w-full rounded-[4px] border border-[#CBD5E1] bg-white px-3 py-1.5 text-sm focus:border-[#0C2340] focus:outline-none"
                      />
                    </label>
                    <label className="block">
                      <span className="text-xs font-semibold text-[#334155]">Description (English)</span>
                      <input
                        type="text"
                        value={st.description.en}
                        onChange={(e) =>
                          updateInsuranceStepField(st.id, (s) => ({
                            ...s,
                            description: { ...s.description, en: e.target.value },
                          }))
                        }
                        className="mt-1 w-full rounded-[4px] border border-[#CBD5E1] bg-white px-3 py-1.5 text-sm focus:border-[#0C2340] focus:outline-none"
                      />
                    </label>
                  </div>
                ))}
              </div>
            </div>
          )}

          {activeTab === 'notices' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between gap-2">
                <p className="text-sm text-[#475569]">
                  {language === 'ne'
                    ? 'तलको पट्टीमा घुम्ने महत्त्वपूर्ण सूचनाहरू यहाँबाट संशोधन गर्नुहोस्।'
                    : 'Edit scrolling notices displayed in the bottom public announcement ticker.'}
                </p>
                <button
                  type="button"
                  onClick={handleAddNotice}
                  className="inline-flex items-center gap-1.5 rounded-[4px] bg-[#1F6F50] px-3 py-1.5 text-xs sm:text-sm font-semibold text-white hover:bg-[#18583F] shrink-0 cursor-pointer"
                >
                  <Plus className="h-4 w-4" aria-hidden="true" />
                  <span>{language === 'ne' ? 'सूचना थप्नुहोस्' : 'Add Notice'}</span>
                </button>
              </div>

              {draft.notices.map((notice, index) => (
                <div
                  key={notice.id}
                  className="rounded-[4px] border border-[#CBD5E1] p-4 bg-[#F7F9FB] space-y-3"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-[#0C2340]">
                      {language === 'ne' ? `सूचना #${index + 1}` : `Notice #${index + 1}`}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleDeleteNotice(notice.id)}
                      aria-label={`Delete notice ${index + 1}`}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-[#9E2A2B] hover:underline cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{language === 'ne' ? 'हटाउनुहोस्' : 'Remove'}</span>
                    </button>
                  </div>
                  <label className="block">
                    <span className="text-xs font-semibold text-[#334155]">
                      सूचना (नेपाली)
                    </span>
                    <textarea
                      rows={2}
                      value={notice.text.ne}
                      onChange={(e) =>
                        handleUpdateNotice(notice.id, 'ne', e.target.value)
                      }
                      className="mt-1 w-full rounded-[4px] border border-[#CBD5E1] bg-white px-3 py-2 text-sm focus:border-[#0C2340] focus:outline-none"
                    />
                  </label>
                  <label className="block">
                    <span className="text-xs font-semibold text-[#334155]">
                      Notice (English)
                    </span>
                    <textarea
                      rows={2}
                      value={notice.text.en}
                      onChange={(e) =>
                        handleUpdateNotice(notice.id, 'en', e.target.value)
                      }
                      className="mt-1 w-full rounded-[4px] border border-[#CBD5E1] bg-white px-3 py-2 text-sm focus:border-[#0C2340] focus:outline-none"
                    />
                  </label>
                </div>
              ))}
            </div>
          )}

          {activeTab === 'hospital' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <label className="block">
                <span className="text-xs font-semibold text-[#334155]">
                  अस्पतालको नाम (नेपाली)
                </span>
                <input
                  type="text"
                  value={draft.hospital.name.ne}
                  onChange={(e) =>
                    setDraft((prev) => ({
                      ...prev,
                      hospital: {
                        ...prev.hospital,
                        name: { ...prev.hospital.name, ne: e.target.value },
                      },
                    }))
                  }
                  className="mt-1 w-full rounded-[4px] border border-[#CBD5E1] px-3 py-2 text-sm focus:border-[#0C2340] focus:outline-none"
                />
              </label>

              <label className="block">
                <span className="text-xs font-semibold text-[#334155]">
                  Hospital Name (English)
                </span>
                <input
                  type="text"
                  value={draft.hospital.name.en}
                  onChange={(e) =>
                    setDraft((prev) => ({
                      ...prev,
                      hospital: {
                        ...prev.hospital,
                        name: { ...prev.hospital.name, en: e.target.value },
                      },
                    }))
                  }
                  className="mt-1 w-full rounded-[4px] border border-[#CBD5E1] px-3 py-2 text-sm focus:border-[#0C2340] focus:outline-none"
                />
              </label>

              <label className="block">
                <span className="text-xs font-semibold text-[#334155]">
                  आकस्मिक सम्पर्क (नेपाली अङ्क)
                </span>
                <input
                  type="text"
                  value={draft.hospital.emergencyPhoneNe}
                  onChange={(e) =>
                    setDraft((prev) => ({
                      ...prev,
                      hospital: {
                        ...prev.hospital,
                        emergencyPhoneNe: e.target.value,
                      },
                    }))
                  }
                  className="mt-1 w-full rounded-[4px] border border-[#CBD5E1] px-3 py-2 text-sm focus:border-[#0C2340] focus:outline-none"
                />
              </label>

              <label className="block">
                <span className="text-xs font-semibold text-[#334155]">
                  Emergency Hotline (English)
                </span>
                <input
                  type="text"
                  value={draft.hospital.emergencyPhone}
                  onChange={(e) =>
                    setDraft((prev) => ({
                      ...prev,
                      hospital: {
                        ...prev.hospital,
                        emergencyPhone: e.target.value,
                      },
                    }))
                  }
                  className="mt-1 w-full rounded-[4px] border border-[#CBD5E1] px-3 py-2 text-sm tabular-nums focus:border-[#0C2340] focus:outline-none"
                />
              </label>

              <label className="block">
                <span className="text-xs font-semibold text-[#334155]">
                  गुनासो सुन्ने अधिकारी सम्पर्क
                </span>
                <input
                  type="text"
                  value={draft.hospital.grievancePhone}
                  onChange={(e) =>
                    setDraft((prev) => ({
                      ...prev,
                      hospital: {
                        ...prev.hospital,
                        grievancePhone: e.target.value,
                      },
                    }))
                  }
                  className="mt-1 w-full rounded-[4px] border border-[#CBD5E1] px-3 py-2 text-sm tabular-nums focus:border-[#0C2340] focus:outline-none"
                />
              </label>

              <label className="block">
                <span className="text-xs font-semibold text-[#334155]">
                  किओस्क चक्र समय (सेकेन्ड) / Auto-Cycle Seconds
                </span>
                <input
                  type="number"
                  min={5}
                  max={120}
                  value={draft.hospital.autoCycleSeconds}
                  onChange={(e) =>
                    setDraft((prev) => ({
                      ...prev,
                      hospital: {
                        ...prev.hospital,
                        autoCycleSeconds: Number(e.target.value),
                      },
                    }))
                  }
                  className="mt-1 w-full rounded-[4px] border border-[#CBD5E1] px-3 py-2 text-sm tabular-nums focus:border-[#0C2340] focus:outline-none"
                />
              </label>
              <div className="sm:col-span-2 rounded-[4px] border border-[#CBD5E1] bg-[#F7F9FB] p-4 space-y-2.5">
                <div className="flex items-center gap-2 text-sm font-bold text-[#0C2340]">
                  <KeyRound className="h-4 w-4" aria-hidden="true" />
                  <span>
                    {language === 'ne'
                      ? 'किओस्क कर्मचारी पिन परिवर्तन (Staff PIN)'
                      : 'Change Kiosk Staff PIN'}
                  </span>
                </div>
                <p className="text-xs text-[#475569]">
                  {language === 'ne'
                    ? 'अद्यावधिक बटन खोल्न प्रयोग हुने ४–६ अङ्कको पिन (डिफल्ट: 2083) परिवर्तन गर्नुहोस्।'
                    : 'Update the 4–6 digit PIN used to unlock Admin Edit on this kiosk (default: 2083).'}
                </p>
                <div className="flex items-center gap-2">
                  <input
                    type="password"
                    inputMode="numeric"
                    maxLength={6}
                    value={newPin}
                    onChange={(e) => {
                      setNewPin(e.target.value.replace(/\D/g, '').slice(0, 6));
                      setPinSavedMsg(null);
                    }}
                    placeholder={language === 'ne' ? 'नयाँ पिन (४-६ अङ्क)' : 'New PIN (4-6 digits)'}
                    className="w-48 rounded-[4px] border border-[#CBD5E1] bg-white px-3 py-2 text-sm tabular-nums focus:border-[#0C2340] focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => void handleUpdateStaffPin()}
                    className="rounded-[4px] bg-[#0C2340] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#091A30] cursor-pointer"
                  >
                    {language === 'ne' ? 'पिन सेभ गर्नुहोस्' : 'Update PIN'}
                  </button>
                  {pinSavedMsg && (
                    <span className="text-xs font-semibold text-[#1F6F50]">
                      {pinSavedMsg}
                    </span>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Footer Actions */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#D8DFE7] bg-[#F7F9FB] px-5 py-3.5 shrink-0">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                onResetDefaults();
                onClose();
              }}
              className="inline-flex items-center gap-1.5 rounded-[4px] border border-[#CBD5E1] bg-white px-3 py-2 text-xs sm:text-sm font-semibold text-[#9E2A2B] hover:bg-[#FEF2F2] cursor-pointer"
            >
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              <span>{language === 'ne' ? 'डिफल्ट रिसेट' : 'Reset Defaults'}</span>
            </button>

            <button
              type="button"
              onClick={handleExportJson}
              className="inline-flex items-center gap-1.5 rounded-[4px] border border-[#CBD5E1] bg-white px-3 py-2 text-xs sm:text-sm font-semibold text-[#334155] hover:bg-[#EFF3F8] hover:text-[#0C2340] cursor-pointer"
            >
              <Download className="h-4 w-4" aria-hidden="true" />
              <span className="hidden sm:inline">
                {language === 'ne' ? 'JSON डाउनलोड' : 'Export JSON'}
              </span>
            </button>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-[4px] border border-[#CBD5E1] bg-white px-4 py-2 text-xs sm:text-sm font-semibold text-[#334155] hover:bg-[#F1F5F9] cursor-pointer"
            >
              {language === 'ne' ? 'रद्द गर्नुहोस्' : 'Cancel'}
            </button>
            <button
              type="button"
              onClick={handleSave}
              className="inline-flex items-center gap-1.5 rounded-[4px] border border-[#0C2340] bg-white px-3.5 py-2 text-xs sm:text-sm font-semibold text-[#0C2340] hover:bg-[#EFF3F8] cursor-pointer"
            >
              <Save className="h-4 w-4" aria-hidden="true" />
              <span>{language === 'ne' ? 'स्थानीय सेभ' : 'Save Local'}</span>
            </button>
            <button
              type="button"
              disabled={!isAdminAuthorized || isPublishing}
              onClick={() => void handlePublish()}
              title={
                isAdminAuthorized
                  ? undefined
                  : language === 'ne'
                  ? 'सबै टिभीमा प्रकाशित गर्न माथि गुगल साइन इन गर्नुहोस्।'
                  : 'Sign in with an authorized Google account above to publish live.'
              }
              className="inline-flex items-center gap-1.5 rounded-[4px] bg-[#1F6F50] px-4 py-2 text-xs sm:text-sm font-semibold text-white hover:bg-[#18583F] disabled:opacity-50 cursor-pointer"
            >
              <CloudUpload className="h-4 w-4" aria-hidden="true" />
              <span>
                {isPublishing
                  ? language === 'ne'
                    ? 'प्रकाशित हुँदै...'
                    : 'Publishing...'
                  : language === 'ne'
                  ? 'लाइभ प्रकाशित'
                  : 'Publish Live'}
              </span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
