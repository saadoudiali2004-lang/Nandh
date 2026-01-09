
import React, { useState, useEffect, useCallback } from 'react';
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
    className={`flex flex-col items-center gap-1 p-2 rounded-2xl transition-all duration-300 ${
      special ? (active ? 'scale-110' : 'bg-gold-primary/10 p-3 -mt-4 shadow-xl shadow-gold-primary/10 rounded-3xl border border-gold-primary/20') : ''
    } ${active ? 'text-gold-primary scale-110' : 'text-white/20 hover:text-white/40'}`}
  >
    <Icon className={`${special ? 'w-6 h-6' : 'w-5 h-5'}`} />
    <span className="text-[8px] font-bold uppercase tracking-widest">{label}</span>
  </Link>
);

const DynamicBackground = () => {
  const hour = new Date().getHours();
  let baseColor = "from-[#011612]";
  let accentColor = "to-[#022C22]";
  let orbColor = "bg-gold-primary/5";
  
  if (hour >= 5 && hour < 8) {
    baseColor = "from-[#064E3B]"; accentColor = "to-[#011612]"; orbColor = "bg-orange-500/10";
  } else if (hour >= 8 && hour < 17) {
    baseColor = "from-[#022C22]"; accentColor = "to-[#064E3B]"; orbColor = "bg-emerald-400/5";
  } else if (hour >= 17 && hour < 19) {
    baseColor = "from-orange-950/40"; accentColor = "to-[#011612]"; orbColor = "bg-orange-400/10";
  }
  
  return (
    <div className={`fixed inset-0 z-[-1] transition-all duration-[3000ms] bg-gradient-to-b ${baseColor} ${accentColor}`}>
      <div className={`absolute top-[-10%] left-[-10%] w-[60%] h-[60%] rounded-full ${orbColor} blur-[120px] animate-pulse duration-[8000ms]`} />
      <div className={`absolute bottom-[-10%] right-[-10%] w-[70%] h-[70%] rounded-full ${orbColor} blur-[140px] animate-pulse duration-[10000ms] delay-1000`} />
      <div className="absolute inset-0 opacity-[0.03] bg-[url('https://www.transparenttextures.com/patterns/natural-paper.png')]" />
    </div>
  );
};

const AppContent = () => {
  const [location, setLocation] = useState<{ lat: number; lon: number } | null>(null);
  const [locationInfo, setLocationInfo] = useState<LocationInfo | null>(null);
  const [weather, setWeather] = useState<WeatherData | null>(null);
  const [prayerData, setPrayerData] = useState<PrayerData | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [lastFetchDate, setLastFetchDate] = useState<string>(new Date().toDateString());
  const [locError, setLocError] = useState<string | null>(null);
  const [loadingMsg, setLoadingMsg] = useState<string>('جاري تحديد موقعك الجغرافي...');
  const [fetchError, setFetchError] = useState(false);
  
  const [settings, setSettings] = useState<AppSettings>(() => {
    const saved = localStorage.getItem('nabd_settings');
    return saved ? JSON.parse(saved) : {
      lang: 'ar', madhab: 'Standard', calculationMethod: 0, 
      notificationsEnabled: true, athanEnabled: true, preAthanMinutes: 10,
      smartSilentMode: true, travelerMode: false, streak: 0,
      lastLogin: new Date().toDateString(), prayerLog: {}
    };
  });

  const locationPath = useLocation().pathname;
  const isAr = settings.lang === 'ar';

  const refreshData = useCallback(async (lat: number, lon: number) => {
    setFetchError(false);
    try {
      setLoadingMsg(isAr ? 'جاري تحديث مواقيت الصلاة...' : 'Updating prayer times...');
      const [info, weatherData] = await Promise.all([
        fetchLocationInfo(lat, lon),
        fetchWeather(lat, lon)
      ]);
      setLocationInfo(info);
      setWeather(weatherData);
      
      const prayers = await fetchPrayerTimes(lat, lon, settings, info.countryCode);
      setPrayerData(prayers);
      setLastFetchDate(new Date().toDateString());
    } catch (err) {
      console.error("Data Refresh Error:", err);
      setFetchError(true);
      setLoadingMsg(isAr ? 'حدث خطأ في الاتصال بالشبكة' : 'Network connection error');
    }
  }, [settings, isAr]);

  useEffect(() => {
    const handleLocationError = (error: GeolocationPositionError) => {
      let msg = isAr ? "تعذر الوصول للموقع بدقة" : "Unable to access precise location";
      switch(error.code) {
        case error.PERMISSION_DENIED: msg = isAr ? "يرجى منح إذن الموقع للعمل" : "Please grant location permission"; break;
        case error.TIMEOUT: msg = isAr ? "استغرق تحديد الموقع وقتاً طويلاً" : "Location request timed out"; break;
      }
      setLocError(msg);
      if (!location) setLocation({ lat: 21.422487, lon: 39.826206 }); // Fallback to Makkah
    };

    const watchId = navigator.geolocation.watchPosition(
      (pos) => {
        const { latitude: lat, longitude: lon } = pos.coords;
        setLocation({ lat, lon });
        setLocError(null);
      },
      handleLocationError,
      { enableHighAccuracy: true, maximumAge: 60000, timeout: 15000 }
    );
    return () => navigator.geolocation.clearWatch(watchId);
  }, [location, isAr]);

  useEffect(() => {
    if (location) refreshData(location.lat, location.lon);
  }, [location, settings.calculationMethod, settings.madhab, refreshData]);

  const handleRetry = () => {
    if (location) {
      refreshData(location.lat, location.lon);
    } else {
      window.location.reload();
    }
  };

  if (!prayerData || !location || fetchError) {
    return (
      <div className="min-h-screen bg-[#011612] flex flex-col items-center justify-center p-10 text-center">
        <NabdLogo className="w-20 h-20 mb-6 animate-logo" />
        <h1 className="text-xl font-bold tracking-[0.4em] text-gold-primary uppercase">Nabd</h1>
        <div className="mt-8 flex flex-col items-center">
           {!fetchError ? (
             <div className="w-8 h-8 border-2 border-gold-primary/20 border-t-gold-primary rounded-full animate-spin mx-auto mb-4"></div>
           ) : (
             <div className="w-12 h-12 bg-red-500/10 rounded-full flex items-center justify-center text-red-500 mb-4">
               <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" /></svg>
             </div>
           )}
           <p className="text-[10px] text-white/40 font-bold uppercase tracking-widest animate-pulse max-w-[200px]">
             {locError || loadingMsg}
           </p>
           {fetchError && (
             <button 
               onClick={handleRetry}
               className="mt-6 px-8 py-3 bg-gold-primary text-black rounded-full text-[10px] font-bold uppercase tracking-widest active:scale-95 transition-all shadow-lg"
             >
               {isAr ? 'إعادة المحاولة' : 'Try Again'}
             </button>
           )}
        </div>
      </div>
    );
  }

  return (
    <div className={`min-h-screen text-white font-sans ${isAr ? 'rtl' : 'ltr'}`}>
      <DynamicBackground />
      <div className="max-w-md mx-auto min-h-screen flex flex-col p-6 pb-32">
        {locError && (
          <div className="mb-4 glass px-4 py-2 rounded-2xl border-orange-500/20 bg-orange-500/5 flex items-center justify-between animate-in slide-in-from-top duration-500">
            <span className="text-[10px] font-bold text-orange-400">
              {isAr ? 'تنبيه: نستخدم موقعاً افتراضياً لتعذر الوصول للـ GPS' : 'Using fallback location due to GPS issue'}
            </span>
            <button onClick={() => setLocError(null)} className="text-orange-400/40 text-xs">✕</button>
          </div>
        )}

        <header className="flex justify-between items-start mb-8">
          <button onClick={() => setIsModalOpen(true)} className="flex items-center gap-3 active:scale-95 transition-transform group">
            <NabdLogo className="w-10 h-10 group-hover:drop-shadow-[0_0_8px_rgba(212,175,55,0.4)]" />
            <div className={`${isAr ? 'text-right' : 'text-left'}`}>
              <h1 className="text-lg font-bold leading-tight group-hover:text-gold-soft transition-colors">{locationInfo?.city || (isAr ? 'نبض' : 'Nabd')}</h1>
              <p className="text-[9px] text-gold-primary font-bold uppercase tracking-widest opacity-60">{locationInfo?.neighborhood || (isAr ? 'موقعك الحالي' : 'Live Location')}</p>
            </div>
          </button>
          <div className="flex flex-col items-end gap-2">
            {weather && <div className="glass px-3 py-1 rounded-full border-white/5 flex items-center gap-2"><span className="text-[10px] font-bold text-white/60">{weather.icon} {weather.temp}°C</span></div>}
            <button onClick={() => setSettings(s => ({ ...s, lang: s.lang === 'ar' ? 'en' : 'ar' }))} className="px-4 py-1.5 rounded-full glass border border-white/5 text-[9px] font-bold tracking-widest transition-all active:scale-90">{settings.lang === 'ar' ? 'EN' : 'عربي'}</button>
          </div>
        </header>

        <Routes>
          <Route path="/" element={
            <div className="space-y-8 animate-in fade-in duration-1000">
              <div className="glass rounded-[48px] p-8 premium-shadow relative overflow-hidden">
                <div className="absolute top-0 right-0 w-40 h-40 bg-gold-primary/5 blur-[80px] rounded-full" />
                <Countdown timings={prayerData.timings} lang={settings.lang} />
                <div className="mt-10 grid grid-cols-3 gap-2">
                  {PRAYER_KEYS.map((p) => (
                    <div key={p.key} className="glass p-4 rounded-[24px] text-center border-white/[0.02] hover:bg-white/[0.03] transition-colors relative">
                      <p className="text-[8px] font-bold text-white/20 uppercase mb-1 tracking-wider">{p.label[settings.lang]}</p>
                      <p className="text-xs font-mono font-bold text-gold-soft">{prayerData.timings[p.key as keyof typeof prayerData.timings]}</p>
                    </div>
                  ))}
                </div>
              </div>
              <HijriCalendar hijri={prayerData.date.hijri} lang={settings.lang} />
              <Dashboard settings={settings} setSettings={setSettings} lang={settings.lang} />
            </div>
          } />
          <Route path="/qibla" element={<QiblaCompass lat={location.lat} lon={location.lon} lang={settings.lang} />} />
          <Route path="/quran" element={<QuranView lang={settings.lang} />} />
          <Route path="/assistant" element={<AIChat lang={settings.lang} timings={prayerData.timings} />} />
          <Route path="/athkar" element={<AthkarView lang={settings.lang} />} />
          <Route path="/mosques" element={<MosqueLocator lat={location.lat} lon={location.lon} lang={settings.lang} />} />
        </Routes>

        <nav className="fixed bottom-6 left-1/2 -translate-x-1/2 w-[94%] max-w-sm glass rounded-[36px] p-2 flex justify-between items-center border border-white/5 shadow-2xl z-50">
          <NavItem to="/" icon={HomeIcon} label={isAr ? 'الرئيسية' : 'Home'} active={locationPath === '/'} />
          <NavItem to="/qibla" icon={CompassIcon} label={isAr ? 'القبلة' : 'Qibla'} active={locationPath === '/qibla'} />
          <NavItem to="/assistant" icon={SparklesIcon} label={isAr ? 'المساعد' : 'Nabd AI'} active={locationPath === '/assistant'} special />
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
    <AppContent />
  </Router>
);

export default App;
