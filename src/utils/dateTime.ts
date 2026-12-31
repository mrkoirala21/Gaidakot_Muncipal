const DEVANAGARI_DIGITS = ['०', '१', '२', '३', '४', '५', '६', '७', '८', '९'];

export const BS_MONTHS_NE = [
  'बैशाख',
  'जेठ',
  'असार',
  'श्रावण',
  'भाद्र',
  'आश्विन',
  'कार्तिक',
  'मंसिर',
  'पौष',
  'माघ',
  'फाल्गुण',
  'चैत्र',
];

export const BS_MONTHS_EN = [
  'Baishakh',
  'Jestha',
  'Ashadh',
  'Shrawan',
  'Bhadra',
  'Ashwin',
  'Kartik',
  'Mangsir',
  'Poush',
  'Magh',
  'Falgun',
  'Chaitra',
];

export const NEPALI_WEEKDAYS = [
  'आइतबार',
  'सोमबार',
  'मंगलबार',
  'बुधबार',
  'बिहिबार',
  'शुक्रबार',
  'शनिबार',
];

export const ENGLISH_WEEKDAYS = [
  'Sunday',
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
];

/**
 * Days per month for Bikram Sambat years 2080–2086 (starting from 2080-01-01 BS = 2023-04-14 AD UTC).
 * Verified against standard Nepali calendar Panchanga references.
 */
const BS_MONTH_DAYS: Record<number, number[]> = {
  2080: [31, 32, 31, 32, 31, 30, 30, 30, 29, 29, 30, 30],
  2081: [31, 32, 31, 32, 31, 30, 30, 30, 29, 30, 29, 31],
  2082: [31, 32, 31, 32, 31, 30, 30, 30, 29, 29, 30, 30],
  2083: [31, 31, 32, 31, 31, 31, 30, 29, 30, 29, 30, 30],
  2084: [31, 31, 32, 31, 31, 30, 30, 30, 29, 30, 29, 31],
  2085: [31, 32, 31, 32, 31, 30, 30, 30, 29, 29, 30, 30],
  2086: [31, 32, 31, 32, 31, 30, 30, 30, 29, 30, 29, 30],
};

const REF_AD_UTC = Date.UTC(2023, 3, 14); // 2023-04-14 = 2080-01-01 BS
const REF_BS_YEAR = 2080;
const MS_PER_DAY = 24 * 60 * 60 * 1000;
const NST_OFFSET_MINUTES = 5 * 60 + 45; // UTC+05:45

export function toDevanagariDigits(value: string | number): string {
  return String(value).replace(/\d/g, (digit) => DEVANAGARI_DIGITS[Number(digit)] ?? digit);
}

export interface NepalTimeParts {
  hours24: number;
  hours12: string;
  minutes: string;
  seconds: string;
  periodEn: 'AM' | 'PM';
  periodNe: string;
  adYear: number;
  adMonthIndex: number; // 0-11
  adDay: number;
  weekdayIndex: number; // 0-6
}

export function getNepalTimeParts(date: Date): NepalTimeParts {
  const nstMs = date.getTime() + NST_OFFSET_MINUTES * 60 * 1000;
  const nst = new Date(nstMs);

  const hours24 = nst.getUTCHours();
  const minutesNum = nst.getUTCMinutes();
  const secondsNum = nst.getUTCSeconds();
  const isPm = hours24 >= 12;
  const hours12Num = hours24 % 12 === 0 ? 12 : hours24 % 12;

  let periodNe = 'बिहान';
  if (hours24 >= 12 && hours24 < 16) periodNe = 'दिउँसो';
  else if (hours24 >= 16 && hours24 < 20) periodNe = 'साँझ';
  else if (hours24 >= 20 || hours24 < 4) periodNe = 'राती';

  return {
    hours24,
    hours12: String(hours12Num).padStart(2, '0'),
    minutes: String(minutesNum).padStart(2, '0'),
    seconds: String(secondsNum).padStart(2, '0'),
    periodEn: isPm ? 'PM' : 'AM',
    periodNe,
    adYear: nst.getUTCFullYear(),
    adMonthIndex: nst.getUTCMonth(),
    adDay: nst.getUTCDate(),
    weekdayIndex: nst.getUTCDay(),
  };
}

export interface BsDateParts {
  year: number;
  monthIndex: number; // 0-11
  day: number;
  inRange: boolean;
}

export function convertAdPartsToBs(adYear: number, adMonthIndex: number, adDay: number): BsDateParts {
  const targetUtc = Date.UTC(adYear, adMonthIndex, adDay);
  let remainingDays = Math.floor((targetUtc - REF_AD_UTC) / MS_PER_DAY);

  if (remainingDays < 0) {
    return { year: REF_BS_YEAR, monthIndex: 0, day: 1, inRange: false };
  }

  const years = Object.keys(BS_MONTH_DAYS)
    .map(Number)
    .sort((a, b) => a - b);

  for (const year of years) {
    const months = BS_MONTH_DAYS[year];
    for (let monthIndex = 0; monthIndex < 12; monthIndex++) {
      const daysInMonth = months[monthIndex];
      if (remainingDays < daysInMonth) {
        return {
          year,
          monthIndex,
          day: remainingDays + 1,
          inRange: true,
        };
      }
      remainingDays -= daysInMonth;
    }
  }

  return {
    year: years[years.length - 1],
    monthIndex: 11,
    day: 30,
    inRange: false,
  };
}

export function formatNepalClock(parts: NepalTimeParts, language: 'ne' | 'en'): string {
  const raw = `${parts.hours12}:${parts.minutes}:${parts.seconds}`;
  if (language === 'ne') {
    return `${parts.periodNe} ${toDevanagariDigits(raw)}`;
  }
  return `${raw} ${parts.periodEn}`;
}

const AD_MONTHS_SHORT = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
];

export function formatCharterDate(
  parts: NepalTimeParts,
  calendar: 'bs' | 'ad',
  language: 'ne' | 'en'
): string {
  if (calendar === 'bs') {
    const bs = convertAdPartsToBs(parts.adYear, parts.adMonthIndex, parts.adDay);
    if (bs.inRange) {
      if (language === 'ne') {
        return `${NEPALI_WEEKDAYS[parts.weekdayIndex]}, ${toDevanagariDigits(bs.day)} ${BS_MONTHS_NE[bs.monthIndex]} ${toDevanagariDigits(bs.year)}`;
      }
      return `${ENGLISH_WEEKDAYS[parts.weekdayIndex].slice(0, 3)}, ${bs.day} ${BS_MONTHS_EN[bs.monthIndex]} ${bs.year} BS`;
    }
  }

  const dayStr = String(parts.adDay).padStart(2, '0');
  if (language === 'ne') {
    return `${NEPALI_WEEKDAYS[parts.weekdayIndex]}, ${toDevanagariDigits(dayStr)} ${AD_MONTHS_SHORT[parts.adMonthIndex]} ${toDevanagariDigits(parts.adYear)}`;
  }
  return `${ENGLISH_WEEKDAYS[parts.weekdayIndex].slice(0, 3)}, ${dayStr} ${AD_MONTHS_SHORT[parts.adMonthIndex]} ${parts.adYear}`;
}
