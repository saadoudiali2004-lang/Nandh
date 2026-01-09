
import React, { useState, useEffect, useCallback, useRef } from 'react';
import { HashRouter as Router, Routes, Route, Link, useLocation } from 'react-router-dom';
import { fetchPrayerTimes, fetchLocationInfo, fetchWeather } from './services/prayerService';
import { PrayerData, AppSettings, WeatherData, LocationInfo } from './types';
import { PRAYER_KEYS } from './constants';
import { HomeIcon, MosqueIcon, CompassIcon, BookIcon, AthkarIcon, SparklesIcon } from './components/Icons';
import Countdown from './components/Countdown';
import QiblaCompass from './components/QiblaCompass';
import QuranView from './components/QuranView';
import Dashboard from './components/Dashboard';
import MosqueLocator from './components/MosqueLocator';
import HijriCalendar from './components/HijriCalendar';
import AthkarView from './components/AthkarView';
import AIChat from './components/AIChat';
import AchievementsModal from './components/AchievementsModal';

const NabdLogo = ({ className }: { className?: string }) => (
  <div className={`relative ${className} flex items-center justify-center`}>
    <svg viewBox="0 0 100 100" className="w-full h-full">
      <defs>
        <linearGradient id="goldGrad" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#D4AF37" />
          <stop offset="100%" stopColor="#B8860B" />
        </linearGradient>
      </defs>
      <circle cx="50" cy="50" r="45" fill="none" stroke="url(#goldGrad)" strokeWidth="1" strokeDasharray="4 4" className="animate-spin-slow" />
      <path d="M50 30L55 45L70 45L58 55L63 70L50 60L37 70L42 55L30 45L45 45L50 30Z" fill="url(#goldGrad)" className="animate-pulse" />
    </svg>
  </div>
);

const NavItem = ({ to, icon: Icon, label, active, special }: any) => (
  <Link 
    to={to} 
    className={`flex flex-col items-center gap-1 p-2 rounded-2xl transition-all duration-300 relative ${
      special ? (active ? 'scale-110' : 'bg-gold-primary/10 p-3 -mt-6 shadow-xl shadow-gold-primary/10 rounded-3xl border border-gold-primary/20') : ''
    } ${active ? 'text-gold-primary scale-110' : 'text-white/20 hover:text-white/40'}`}
  >
    <Icon className={`${special ? 'w-6 h-6' : 'w-5 h-5'}`} />
    <span className="text-[8px] font-bold uppercase tracking-widest">{label}</span>
    {active && !special && <div className="absolute -bottom-1 w-1 h-1 bg-gold-primary rounded-full shadow-[0_0_5px_rgba(212,175,55,1)]" />}
  </Link>
);

const DynamicBackground = () => {
  const hour = new Date().getHours();
  let baseColor = "from-[#011612]";
  let accentColor = "to-[#022C22]";
  let orbColor = "bg-gold-primary/5";
  
  if (hour >= 5 && hour < 8) { baseColor = "from-[#064E3B]"; accentColor = "to-[#011612]"; orbColor = "bg-orange-500/10"; }
  else if (hour >= 8 && hour < 17) { baseColor = "from-[#022C22]"; accentColor = "to-[#064E3B]"; orbColor = "bg-emerald-400/5"; }
  else if (hour >= 17 && hour < 19) { baseColor = "from-orange-950/40"; accentColor = "to-[#011612]"; orbColor = "bg-orange-400/10"; }
  
  return (
    <div className={`fixed inset-0 z-[-1] transition-all duration-[3000ms] bg-gradient-to-b ${baseColor} ${accentColor}`}>
      <div className={`absolute top-[-10%] left-[-10%] w-[60%] h-[60%] rounded-full ${orbColor} blur-[120px] animate-pulse duration-[8000ms]`} />
      <div className={`absolute bottom-[-10%] right-[-10%] w-[70%] h-[70%] rounded-full ${orbColor} blur-[140px] animate-pulse duration-[10000ms] delay-1000`} />
    </div>
  );
};

const AppContent = () => {
  const [location, setLocation] = useState<{ lat: number; lon: number } | null>(null);
  const [locationInfo, setLocationInfo] = useState<LocationInfo | null>(() => {
    const saved = localStorage.getItem('nabd_cached_loc');
    return saved ? JSON.parse(saved) : null;
  });
  const [weather, setWeather] = useState<WeatherData | null>(null);
  const [prayerData, setPrayerData] = useState<PrayerData | null>(() => {
    const saved = localStorage.getItem('nabd_cached_prayers');
    return saved ? JSON.parse(saved) : null;
  });
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [locError, setLocError] = useState<string | null>(null);
  const [loadingMsg, setLoadingMsg] = useState<string>('جاري تحديد موقعك...');
  const [isOffline, setIsOffline] = useState(false);
  
  const isMounted = useRef(true);
  const lastUpdateRef = useRef<number>(0);
  const abortControllerRef = useRef<AbortController | null>(null);

  const [settings, setSettings] = useState<AppSettings>(() => {
    const saved = localStorage.getItem('nabd_settings');
    return saved ? JSON.parse(saved) : {
      lang: 'ar', madhab: 'Standard', calculationMethod: 3, 
      notificationsEnabled: true, athanEnabled: true, preAthanMinutes: 10,
      smartSilentMode: true, travelerMode: false, streak: 0,
      lastLogin: new Date().toDateString(), prayerLog: {}
    };
  });

  useEffect(() => {
    localStorage.setItem('nabd_settings', JSON.stringify(settings));
  }, [settings]);

  const locationPath = useLocation().pathname;
  const isAr = settings.lang === 'ar';

  const togglePrayer = (prayerKey: string) => {
    const today = new Date().toDateString();
    setSettings(prev => {
      const currentLog = prev.prayerLog[today] || [];
      const newLog = currentLog.includes(prayerKey) ? currentLog.filter(k => k !== prayerKey) : [...currentLog, prayerKey];
      return { ...prev, prayerLog: { ...prev.prayerLog, [today]: newLog } };
    });
  };

  const refreshData = useCallback(async (lat: number, lon: number) => {
    const now = Date.now();
    if (now - lastUpdateRef.current < 4000) return;
    lastUpdateRef.current = now;

    // إلغاء أي طلب سابق لضمان عدم حدوث تداخل
    if (abortControllerRef.current) abortControllerRef.current.abort();
    abortControllerRef.current = new AbortController();

    try {
      if (isMounted.current) setLoadingMsg(isAr ? 'تحديث المواقيت...' : 'Updating...');
      
      const [info, weatherData] = await Promise.all([
        fetchLocationInfo(lat, lon).catch(() => locationInfo || { city: 'الجزائر العاصمة', neighborhood: '', countryCode: 'DZ' }),
        fetchWeather(lat, lon).catch(() => null)
      ]);

      if (!isMounted.current) return;
      setLocationInfo(info);
      localStorage.setItem('nabd_cached_loc', JSON.stringify(info));
      if (weatherData) setWeather(weatherData);
      
      const prayers = await fetchPrayerTimes(lat, lon, settings, info.countryCode);
      if (isMounted.current) {
        setPrayerData(prayers);
        localStorage.setItem('nabd_cached_prayers', JSON.stringify(prayers));
        setIsOffline(false);
      }
    } catch (err: any) {
      if (err.name === 'AbortError') return; // تجاهل أخطاء الإجهاض المقصودة
      console.warn("Refresh issue, keeping cached data.");
      if (prayerData) setIsOffline(true);
    }
  }, [settings, isAr, locationInfo, prayerData]);

  useEffect(() => {
    isMounted.current = true;
    const fetchLoc = () => {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          if (isMounted.current) setLocation({ lat: pos.coords.latitude, lon: pos.coords.longitude });
        },
        () => {
          if (isMounted.current) {
            setLocError(isAr ? "يرجى تفعيل الموقع" : "Please enable location");
            if (!location) setLocation({ lat: 21.422487, lon: 39.826206 }); // Makkah fallback
          }
        },
        { timeout: 8000 }
      );
    };
    fetchLoc();
    return () => { 
      isMounted.current = false;
      if (abortControllerRef.current) abortControllerRef.current.abort();
    };
  }, [isAr]);

  useEffect(() => {
    if (location) refreshData(location.lat, location.lon);
  }, [location, settings.calculationMethod, settings.madhab, refreshData]);

  if (!prayerData && !location) {
    return (
      <div className="min-h-screen bg-[#011612] flex flex-col items-center justify-center p-10 text-center">
        <NabdLogo className="w-20 h-20 mb-6 animate-logo" />
        <h1 className="text-xl font-bold tracking-[0.4em] text-gold-primary uppercase">Nabd</h1>
        <p className="mt-8 text-[10px] text-white/40 font-bold uppercase tracking-widest animate-pulse">
          {locError || loadingMsg}
        </p>
      </div>
    );
  }

  const today = new Date().toDateString();
  const loggedPrayers = settings.prayerLog[today] || [];

  return (
    <div className={`min-h-screen text-white font-sans ${isAr ? 'rtl' : 'ltr'} safe-area-padding`}>
      <DynamicBackground />
      <div className="max-w-md mx-auto min-h-screen flex flex-col p-6 pb-32">
        {isOffline && (
          <div className="mb-4 glass px-4 py-2 rounded-2xl border-orange-500/20 bg-orange-500/5 text-center animate-in slide-in-from-top">
            <span className="text-[9px] font-bold text-orange-400 uppercase tracking-widest">
              {isAr ? 'يعمل بدون إنترنت - البيانات قديمة' : 'Offline Mode - Cached Data'}
            </span>
          </div>
        )}

        <header className="flex justify-between items-start mb-8">
          <button onClick={() => setIsModalOpen(true)} className="flex items-center gap-3 active:scale-95 transition-transform group">
            <NabdLogo className="w-10 h-10 group-hover:drop-shadow-[0_0_8px_rgba(212,175,55,0.4)]" />
            <div className={`${isAr ? 'text-right' : 'text-left'}`}>
              <h1 className="text-lg font-bold leading-tight">{locationInfo?.city || 'نبض'}</h1>
              <p className="text-[9px] text-gold-primary font-bold uppercase tracking-widest opacity-60">
                {locationInfo?.neighborhood || (isAr ? 'موقعك المباشر' : 'Live Location')}
              </p>
            </div>
          </button>
          <div className="flex flex-col items-end gap-2">
            {weather && <div className="glass px-3 py-1 rounded-full border-white/5 flex items-center gap-2 text-[10px] font-bold text-white/60">{weather.icon} {weather.temp}°C</div>}
            <button onClick={() => setSettings(s => ({ ...s, lang: s.lang === 'ar' ? 'en' : 'ar' }))} className="px-4 py-1.5 rounded-full glass border border-white/5 text-[9px] font-bold tracking-widest transition-all active:scale-90">{settings.lang === 'ar' ? 'EN' : 'عربي'}</button>
          </div>
        </header>

        {prayerData && (
          <Routes>
            <Route path="/" element={
              <div className="space-y-8 animate-in fade-in duration-1000">
                <div className="glass rounded-[48px] p-8 premium-shadow relative overflow-hidden">
                  <Countdown timings={prayerData.timings} lang={settings.lang} />
                  <div className="mt-10 grid grid-cols-3 gap-3">
                    {PRAYER_KEYS.map((p) => {
                      const isDone = loggedPrayers.includes(p.key);
                      return (
                        <button 
                          key={p.key} 
                          onClick={() => togglePrayer(p.key)}
                          className={`glass p-4 rounded-[24px] text-center border-white/[0.02] transition-all relative group active:scale-95 ${isDone ? 'bg-gold-primary/10 border-gold-primary/30' : ''}`}
                        >
                          <p className={`text-[8px] font-bold uppercase mb-1 tracking-wider ${isDone ? 'text-gold-primary' : 'text-white/20'}`}>{p.label[settings.lang]}</p>
                          <p className={`text-xs font-mono font-bold ${isDone ? 'text-white' : 'text-gold-soft'}`}>{prayerData.timings[p.key as keyof typeof prayerData.timings]}</p>
                          {isDone && <div className="absolute -top-1 -right-1 w-4 h-4 bg-gold-primary rounded-full flex items-center justify-center text-[8px] text-[#011612] shadow-lg">✓</div>}
                        </button>
                      );
                    })}
                  </div>
                </div>
                <HijriCalendar hijri={prayerData.date.hijri} lang={settings.lang} />
                <Dashboard settings={settings} setSettings={setSettings} lang={settings.lang} />
              </div>
            } />
            <Route path="/qibla" element={<QiblaCompass lat={location?.lat || 21.42} lon={location?.lon || 39.82} lang={settings.lang} />} />
            <Route path="/quran" element={<QuranView lang={settings.lang} />} />
            <Route path="/assistant" element={<AIChat lang={settings.lang} timings={prayerData.timings} />} />
            <Route path="/athkar" element={<AthkarView lang={settings.lang} />} />
            <Route path="/mosques" element={<MosqueLocator lat={location?.lat || 21.42} lon={location?.lon || 39.82} lang={settings.lang} />} />
          </Routes>
        )}

        <nav className="fixed bottom-6 left-1/2 -translate-x-1/2 w-[94%] max-w-sm glass rounded-[36px] p-2.5 flex justify-between items-center border border-white/5 shadow-2xl z-50 backdrop-blur-3xl">
          <NavItem to="/" icon={HomeIcon} label={isAr ? 'الرئيسية' : 'Home'} active={locationPath === '/'} />
          <NavItem to="/qibla" icon={CompassIcon} label={isAr ? 'القبلة' : 'Qibla'} active={locationPath === '/qibla'} />
          <NavItem to="/assistant" icon={SparklesIcon} label={isAr ? 'نبض AI' : 'Nabd AI'} active={locationPath === '/assistant'} special />
          <NavItem to="/quran" icon={BookIcon} label={isAr ? 'القرآن' : 'Quran'} active={locationPath === '/quran'} />
          <NavItem to="/athkar" icon={AthkarIcon} label={isAr ? 'الأذكار' : 'Athkar'} active={locationPath === '/athkar'} />
        </nav>

        <AchievementsModal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} lang={settings.lang} streak={settings.streak} />
      </div>
    </div>
  );
};

const App = () => (
  <Router>
    <style>{`
      .safe-area-padding {
        padding-top: env(safe-area-inset-top);
        padding-bottom: env(safe-area-inset-bottom);
      }
      .scrollbar-hide::-webkit-scrollbar { display: none; }
      .animate-logo { animation: pulse-logo 4s infinite ease-in-out; }
      @keyframes pulse-logo {
        0%, 100% { transform: scale(1); filter: drop-shadow(0 0 0 rgba(212,175,55,0)); }
        50% { transform: scale(1.05); filter: drop-shadow(0 0 15px rgba(212,175,55,0.4)); }
      }
    `}</style>
    <AppContent />
  </Router>
);

export default App;
