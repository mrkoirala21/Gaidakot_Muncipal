export type Language = 'ne' | 'en';
export type CalendarType = 'bs' | 'ad';
export type DepartmentId = 'opd' | 'lab' | 'xray' | 'usg';

export interface BilingualText {
  ne: string;
  en: string;
}

export interface ServiceItem {
  id: string;
  name: BilingualText;
  code?: string;
  documents: BilingualText;
  turnaroundTime: BilingualText;
  room: BilingualText;
  responsibleUnit: BilingualText;
  contact: string;
  note?: BilingualText;
}

export interface DepartmentData {
  id: DepartmentId;
  shortLabel: string;
  title: BilingualText;
  subtitle: BilingualText;
  hours: BilingualText;
  locationSummary: BilingualText;
  headOfficer: BilingualText;
  headContact: string;
  statusText: BilingualText;
  policyNote: BilingualText;
  services: ServiceItem[];
}

export interface NoticeItem {
  id: string;
  category: 'hours' | 'emergency' | 'insurance' | 'grievance' | 'general';
  text: BilingualText;
}

export interface HospitalInfo {
  name: BilingualText;
  municipality: BilingualText;
  charterTitle: BilingualText;
  emergencyPhone: string;
  emergencyPhoneNe: string;
  ambulancePhone: string;
  ambulancePhoneNe: string;
  grievanceOfficer: BilingualText;
  grievancePhone: string;
  websiteNote: BilingualText;
  autoCycleSeconds: number;
  lastUpdated: BilingualText;
}

export interface OfficialProfile {
  id: string;
  role: BilingualText;
  name: BilingualText;
  phone: string;
  phoneNe: string;
  photo: string;
}

export interface InsuranceStepItem {
  id: string;
  step: number;
  title: BilingualText;
  description: BilingualText;
}

export interface CriticalServiceItem {
  id: string;
  kind: 'emergency' | 'ambulance' | 'pharmacy';
  title: BilingualText;
  hours: BilingualText;
  phone: string;
  phoneNe: string;
  location: BilingualText;
}

export type DoctorDutyStatus = 'available' | 'break' | 'off';

export interface DoctorOnDutyItem {
  id: string;
  name: BilingualText;
  specialty: BilingualText;
  room: BilingualText;
  shift: BilingualText;
  status: DoctorDutyStatus;
}

export interface BadapatraData {
  hospital: HospitalInfo;
  departments: DepartmentData[];
  officials: OfficialProfile[];
  notices: NoticeItem[];
  insuranceSteps: InsuranceStepItem[];
  criticalServices: CriticalServiceItem[];
  doctorsOnDuty: DoctorOnDutyItem[];
}

