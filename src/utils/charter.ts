import type {
  BadapatraData,
  DepartmentData,
  DepartmentId,
  ServiceItem,
} from '../types/badapatra';

export const DEPARTMENT_ORDER: DepartmentId[] = ['opd', 'lab', 'xray', 'usg'];
export const STORAGE_KEY = 'gbh_badapatra_data_v5';

export function parseHashToDepartment(
  hash: string,
  validIds: DepartmentId[] = DEPARTMENT_ORDER
): DepartmentId {
  const cleaned = hash.replace(/^#\/?/, '').trim().toLowerCase();
  if (validIds.includes(cleaned as DepartmentId)) {
    return cleaned as DepartmentId;
  }
  return validIds[0];
}

export function getNextDepartmentId(
  currentId: DepartmentId,
  orderedIds: DepartmentId[] = DEPARTMENT_ORDER,
  direction: 1 | -1 = 1
): DepartmentId {
  const idx = orderedIds.indexOf(currentId);
  if (idx === -1) return orderedIds[0];
  const nextIndex = (idx + direction + orderedIds.length) % orderedIds.length;
  return orderedIds[nextIndex];
}

export interface SearchResultItem {
  departmentId: DepartmentId;
  departmentShortLabel: string;
  departmentTitleNe: string;
  departmentTitleEn: string;
  service: ServiceItem;
}

export function filterServices(
  departments: DepartmentData[],
  activeDepartmentId: DepartmentId,
  query: string,
  searchAllDepartments: boolean
): SearchResultItem[] {
  const normalized = query.trim().toLowerCase();
  const scope = searchAllDepartments || normalized.length > 0
    ? departments
    : departments.filter((dept) => dept.id === activeDepartmentId);

  const results: SearchResultItem[] = [];

  for (const dept of scope) {
    for (const service of dept.services) {
      if (!normalized) {
        results.push({
          departmentId: dept.id,
          departmentShortLabel: dept.shortLabel,
          departmentTitleNe: dept.title.ne,
          departmentTitleEn: dept.title.en,
          service,
        });
        continue;
      }

      const haystack = [
        service.code ?? '',
        service.name.ne,
        service.name.en,
        service.documents.ne,
        service.documents.en,
        service.turnaroundTime.ne,
        service.turnaroundTime.en,
        service.room.ne,
        service.room.en,
        service.responsibleUnit.ne,
        service.responsibleUnit.en,
        service.contact,
        dept.shortLabel,
        dept.title.ne,
        dept.title.en,
      ]
        .join(' ')
        .toLowerCase();

      if (haystack.includes(normalized)) {
        results.push({
          departmentId: dept.id,
          departmentShortLabel: dept.shortLabel,
          departmentTitleNe: dept.title.ne,
          departmentTitleEn: dept.title.en,
          service,
        });
      }
    }
  }

  return results;
}

export function mergeStoredData(
  defaultData: BadapatraData,
  rawJson: string | null
): BadapatraData {
  if (!rawJson) return defaultData;
  try {
    const parsed = JSON.parse(rawJson) as Partial<BadapatraData>;
    if (!parsed || typeof parsed !== 'object') return defaultData;

    const validDepartments =
      Array.isArray(parsed.departments) &&
      parsed.departments.length === defaultData.departments.length &&
      parsed.departments.every(
        (dept) =>
          dept &&
          typeof dept.id === 'string' &&
          Array.isArray(dept.services) &&
          dept.title &&
          typeof dept.title.ne === 'string' &&
          typeof dept.title.en === 'string'
      );

    if (!validDepartments) return defaultData;

    const validNotices =
      Array.isArray(parsed.notices) &&
      parsed.notices.every(
        (n) => n && typeof n.id === 'string' && n.text && typeof n.text.ne === 'string'
      );

    const validOfficials =
      Array.isArray(parsed.officials) &&
      parsed.officials.length > 0 &&
      parsed.officials.every(
        (o) =>
          o &&
          typeof o.id === 'string' &&
          o.name &&
          typeof o.name.ne === 'string' &&
          o.role &&
          typeof o.role.ne === 'string'
      );

    const validInsuranceSteps =
      Array.isArray(parsed.insuranceSteps) &&
      parsed.insuranceSteps.length > 0 &&
      parsed.insuranceSteps.every(
        (s) =>
          s &&
          typeof s.id === 'string' &&
          s.title &&
          typeof s.title.ne === 'string' &&
          s.description &&
          typeof s.description.ne === 'string'
      );

    const validCriticalServices =
      Array.isArray(parsed.criticalServices) &&
      parsed.criticalServices.length > 0 &&
      parsed.criticalServices.every(
        (c) =>
          c &&
          typeof c.id === 'string' &&
          c.title &&
          typeof c.title.ne === 'string' &&
          typeof c.phone === 'string'
      );

    const validDoctorsOnDuty =
      Array.isArray(parsed.doctorsOnDuty) &&
      parsed.doctorsOnDuty.length > 0 &&
      parsed.doctorsOnDuty.every(
        (d) =>
          d &&
          typeof d.id === 'string' &&
          d.name &&
          typeof d.name.ne === 'string' &&
          d.specialty &&
          typeof d.specialty.ne === 'string'
      );

    return {
      hospital:
        parsed.hospital && typeof parsed.hospital.emergencyPhone === 'string'
          ? { ...defaultData.hospital, ...parsed.hospital }
          : defaultData.hospital,
      departments: parsed.departments as DepartmentData[],
      officials: validOfficials
        ? (parsed.officials as BadapatraData['officials'])
        : defaultData.officials,
      notices: validNotices ? (parsed.notices as BadapatraData['notices']) : defaultData.notices,
      insuranceSteps: validInsuranceSteps
        ? (parsed.insuranceSteps as BadapatraData['insuranceSteps'])
        : defaultData.insuranceSteps,
      criticalServices: validCriticalServices
        ? (parsed.criticalServices as BadapatraData['criticalServices'])
        : defaultData.criticalServices,
      doctorsOnDuty: validDoctorsOnDuty
        ? (parsed.doctorsOnDuty as BadapatraData['doctorsOnDuty'])
        : defaultData.doctorsOnDuty,
    };
  } catch {
    return defaultData;
  }
}

export interface ServiceValidationResult {
  valid: boolean;
  errors: Record<string, string>;
}

export function validateServiceItem(item: ServiceItem): ServiceValidationResult {
  const errors: Record<string, string> = {};

  if (!item.name.ne.trim() && !item.name.en.trim()) {
    errors.name = 'सेवाको नाम अनिवार्य छ / Service name is required.';
  }
  if (!item.room.ne.trim() && !item.room.en.trim()) {
    errors.room = 'कोठा नं. अनिवार्य छ / Room number is required.';
  }
  if (!item.turnaroundTime.ne.trim() && !item.turnaroundTime.en.trim()) {
    errors.turnaroundTime = 'लाग्ने समय अनिवार्य छ / Turnaround time is required.';
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
  };
}
