
export type PrayerName = 'Fajr' | 'Sunrise' | 'Dhuhr' | 'Asr' | 'Maghrib' | 'Isha';

export interface PrayerTimings {
  Fajr: string;
  Sunrise: string;
  Dhuhr: string;
  Asr: string;
  Maghrib: string;
  Isha: string;
  Imsak: string;
  Midnight: string;
  Firstthird: string;
  Lastthird: string;
}

export interface HijriDate {
  date: string;
  format: string;
  day: string;
  weekday: { en: string; ar: string };
  month: { number: number; en: string; ar: string };
  year: string;
}

export interface PrayerData {
  timings: PrayerTimings;
  date: {
    gregorian: { date: string; weekday: { en: string } };
    hijri: HijriDate;
  };
  meta: {
    latitude: number;
    longitude: number;
    timezone: string;
    method: { id: number; name: string };
  };
}

export interface WeatherData {
  temp: number;
  condition: string;
  icon: string;
}

export interface LocationInfo {
  city: string;
  neighborhood: string;
  countryCode: string;
}

export type Language = 'ar' | 'en';
export type Madhab = 'Standard' | 'Hanafi';

export interface AppSettings {
  lang: Language;
  madhab: Madhab;
  calculationMethod: number;
  notificationsEnabled: boolean;
  athanEnabled: boolean;
  preAthanMinutes: number; 
  smartSilentMode: boolean;
  travelerMode: boolean;
  streak: number;
  lastLogin: string;
  prayerLog: Record<string, string[]>; 
}
