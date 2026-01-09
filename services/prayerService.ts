
import { PrayerData, AppSettings, WeatherData, LocationInfo } from '../types';

const ALADHAN_BASE = 'https://api.aladhan.com/v1';
const GOOGLE_API_KEY = 'AIzaSyBdJX5aLPWC1d_wN7t_NSVzhd-JGBoCBHM';

/**
 * وظيفة fetch آمنة مع مهلة زمنية لتجنب التعليق
 */
async function fetchWithTimeout(url: string, options: any = {}, timeout = 8000) {
  const controller = new AbortController();
  const id = setTimeout(() => controller.abort(), timeout);
  try {
    const response = await fetch(url, { ...options, signal: controller.signal });
    clearTimeout(id);
    return response;
  } catch (error) {
    clearTimeout(id);
    throw error;
  }
}

const getMethodByCountry = (countryCode: string): number => {
  const mapping: Record<string, number> = {
    'DZ': 3, 'SA': 4, 'EG': 5, 'PK': 1, 'FR': 12,
  };
  return mapping[countryCode.toUpperCase()] || 3;
};

export const fetchLocationInfo = async (lat: number, lon: number): Promise<LocationInfo> => {
  try {
    const googleRes = await fetchWithTimeout(`https://maps.googleapis.com/maps/api/geocode/json?latlng=${lat},${lon}&key=${GOOGLE_API_KEY}&language=ar`);
    const googleData = await googleRes.json();
    
    if (googleData.status === 'OK' && googleData.results.length > 0) {
      const addressComponents = googleData.results[0].address_components;
      const city = addressComponents.find((c: any) => c.types.includes('locality'))?.long_name || 
                   addressComponents.find((c: any) => c.types.includes('administrative_area_level_2'))?.long_name || 
                   'مدينة غير معروفة';
      const countryCode = addressComponents.find((c: any) => c.types.includes('country'))?.short_name || 'DZ';
      return { city, neighborhood: '', countryCode };
    }
  } catch (e) {
    console.warn("Geocoding failed, using fallback...");
  }
  
  // Fallback to OpenStreetMap
  try {
    const fallbackRes = await fetchWithTimeout(`https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${lat}&lon=${lon}&accept-language=ar`);
    const fallbackData = await fallbackRes.json();
    if (fallbackData.address) {
      return {
        city: fallbackData.address.city || fallbackData.address.town || fallbackData.address.state || 'الجزائر',
        neighborhood: fallbackData.address.suburb || '',
        countryCode: fallbackData.address.country_code?.toUpperCase() || 'DZ'
      };
    }
  } catch (err) {}
  
  return { city: 'الجزائر العاصمة', neighborhood: 'موقع تقديري', countryCode: 'DZ' };
};

export const fetchWeather = async (lat: number, lon: number): Promise<WeatherData> => {
  try {
    const response = await fetchWithTimeout(`https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current_weather=true`);
    const data = await response.json();
    const temp = Math.round(data.current_weather.temperature);
    const code = data.current_weather.weathercode;
    const getIcon = (c: number) => {
      if (c <= 3) return '☀️';
      if (c <= 48) return '☁️';
      if (c <= 67) return '🌧️';
      return '⚡';
    };
    return { temp, condition: 'Clear', icon: getIcon(code) };
  } catch (e) {
    return { temp: 22, condition: 'Clear', icon: '☀️' };
  }
};

export const fetchPrayerTimes = async (lat: number, lon: number, settings: AppSettings, countryCode?: string): Promise<PrayerData> => {
  const code = countryCode?.toUpperCase() || 'DZ';
  const method = code === 'DZ' ? 3 : (settings.calculationMethod || getMethodByCountry(code));
  const school = settings.madhab === 'Hanafi' ? 1 : 0;
  
  const response = await fetchWithTimeout(`${ALADHAN_BASE}/timings?latitude=${lat}&longitude=${lon}&method=${method}&school=${school}&adjustment=1`);
  if (!response.ok) throw new Error('Prayer times fetch failed');
  const result = await response.json();
  return result.data;
};

export const getQiblaDirection = (lat: number, lon: number): number => {
  const makkahLat = 21.422487;
  const makkahLon = 39.826206;
  const dLon = (makkahLon - lon) * (Math.PI / 180);
  const lat1 = lat * (Math.PI / 180);
  const lat2 = makkahLat * (Math.PI / 180);
  const y = Math.sin(dLon);
  const x = Math.cos(lat1) * Math.tan(lat2) - Math.sin(lat1) * Math.cos(dLon);
  return (Math.atan2(y, x) * (180 / Math.PI) + 360) % 360;
};

export const getNextPrayer = (timings: any) => {
  const now = new Date();
  const prayerOrder = ['Fajr', 'Sunrise', 'Dhuhr', 'Asr', 'Maghrib', 'Isha'];
  const currentTimes = prayerOrder.map(name => {
    const [hours, minutes] = timings[name].split(':');
    const pTime = new Date();
    pTime.setHours(parseInt(hours), parseInt(minutes), 0, 0);
    return { name, time: pTime };
  });
  const next = currentTimes.find(p => p.time > now);
  if (!next) {
    const tomFajr = new Date(currentTimes[0].time);
    tomFajr.setDate(tomFajr.getDate() + 1);
    return { name: 'Fajr', time: tomFajr };
  }
  return next;
};
