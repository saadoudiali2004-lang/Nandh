
import { PrayerData, AppSettings, WeatherData, LocationInfo } from '../types';

const ALADHAN_BASE = 'https://api.aladhan.com/v1';
const GOOGLE_API_KEY = 'AIzaSyBdJX5aLPWC1d_wN7t_NSVzhd-JGBoCBHM';

const cache = {
  location: { data: null as LocationInfo | null, timestamp: 0 },
  weather: { data: null as WeatherData | null, timestamp: 0 }
};

const CACHE_DURATION = 1000 * 60 * 15; // 15 minutes cache

async function fetchWithTimeout(url: string, options: any = {}, timeout = 12000) {
  const controller = new AbortController();
  const id = setTimeout(() => controller.abort(), timeout);
  
  try {
    const response = await fetch(url, { 
      ...options, 
      signal: options.signal || controller.signal,
      headers: { 'Accept': 'application/json', ...options.headers }
    });
    clearTimeout(id);
    return response;
  } catch (error: any) {
    clearTimeout(id);
    throw error;
  }
}

async function retryFetch(fn: () => Promise<any>, retries = 2, delay = 1000): Promise<any> {
  try {
    return await fn();
  } catch (error: any) {
    if (retries <= 0 || error.name === 'AbortError') throw error;
    await new Promise(resolve => setTimeout(resolve, delay));
    return retryFetch(fn, retries - 1, delay * 1.5);
  }
}

export const fetchLocationInfo = async (lat: number, lon: number): Promise<LocationInfo> => {
  const now = Date.now();
  if (cache.location.data && (now - cache.location.timestamp < CACHE_DURATION)) {
    return cache.location.data;
  }

  // محاولة جوجل بصمت
  try {
    const googleRes = await fetchWithTimeout(`https://maps.googleapis.com/maps/api/geocode/json?latlng=${lat},${lon}&key=${GOOGLE_API_KEY}&language=ar`);
    const googleData = await googleRes.json();
    if (googleData.status === 'OK' && googleData.results.length > 0) {
      const addressComponents = googleData.results[0].address_components;
      const city = addressComponents.find((c: any) => c.types.includes('locality'))?.long_name || 
                   addressComponents.find((c: any) => c.types.includes('administrative_area_level_2'))?.long_name || 'غير معروف';
      const countryCode = addressComponents.find((c: any) => c.types.includes('country'))?.short_name || 'DZ';
      const result = { city, neighborhood: '', countryCode };
      cache.location = { data: result, timestamp: now };
      return result;
    }
  } catch (e) { /* صمت */ }
  
  // محاولة OSM البديلة بصمت
  try {
    const fallbackRes = await fetchWithTimeout(`https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${lat}&lon=${lon}&accept-language=ar`, {
      headers: { 'User-Agent': 'NabdApp/1.0' }
    });
    const fallbackData = await fallbackRes.json();
    if (fallbackData.address) {
      const result = {
        city: fallbackData.address.city || fallbackData.address.town || fallbackData.address.state || 'الجزائر',
        neighborhood: fallbackData.address.suburb || '',
        countryCode: fallbackData.address.country_code?.toUpperCase() || 'DZ'
      };
      cache.location = { data: result, timestamp: now };
      return result;
    }
  } catch (err) { /* صمت */ }
  
  return { city: 'الموقع الحالي', neighborhood: 'جاري التحديد...', countryCode: 'DZ' };
};

export const fetchWeather = async (lat: number, lon: number): Promise<WeatherData> => {
  const now = Date.now();
  if (cache.weather.data && (now - cache.weather.timestamp < CACHE_DURATION)) {
    return cache.weather.data;
  }
  try {
    const response = await retryFetch(() => fetchWithTimeout(`https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current_weather=true`));
    const data = await response.json();
    const result = { temp: Math.round(data.current_weather.temperature), condition: 'Clear', icon: data.current_weather.weathercode <= 3 ? '☀️' : '☁️' };
    cache.weather = { data: result, timestamp: now };
    return result;
  } catch (e) {
    return { temp: 22, condition: 'Clear', icon: '☀️' };
  }
};

export const fetchPrayerTimes = async (lat: number, lon: number, settings: AppSettings, countryCode?: string): Promise<PrayerData> => {
  const code = countryCode?.toUpperCase() || 'DZ';
  const method = settings.calculationMethod || (code === 'DZ' ? 3 : 4);
  const school = settings.madhab === 'Hanafi' ? 1 : 0;
  
  return retryFetch(async () => {
    const response = await fetchWithTimeout(`${ALADHAN_BASE}/timings?latitude=${lat}&longitude=${lon}&method=${method}&school=${school}&adjustment=1`);
    if (!response.ok) throw new Error('API_FAIL');
    const result = await response.json();
    return result.data;
  }, 2);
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
