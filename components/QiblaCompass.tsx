
import React, { useState, useEffect } from 'react';
import { getQiblaDirection } from '../services/prayerService';
import { Language } from '../types';

interface Props {
  lat: number;
  lon: number;
  lang: Language;
}

const QiblaCompass: React.FC<Props> = ({ lat, lon, lang }) => {
  const [heading, setHeading] = useState(0);
  const qiblaAngle = getQiblaDirection(lat, lon);
  const isAr = lang === 'ar';

  useEffect(() => {
    const handleOrientation = (e: DeviceOrientationEvent) => {
      const webkitHeading = (e as any).webkitCompassHeading;
      if (webkitHeading !== undefined) {
        setHeading(webkitHeading);
      } else if (e.alpha !== null) {
        setHeading(360 - e.alpha);
      }
    };

    // Check for permissions if needed (iOS 13+)
    if (typeof (DeviceOrientationEvent as any).requestPermission === 'function') {
      (DeviceOrientationEvent as any).requestPermission()
        .then((permissionState: string) => {
          if (permissionState === 'granted') {
            window.addEventListener('deviceorientation', handleOrientation);
          }
        })
        .catch(console.error);
    } else {
      window.addEventListener('deviceorientation', handleOrientation);
    }

    return () => window.removeEventListener('deviceorientation', handleOrientation);
  }, []);

  return (
    <div className="flex flex-col items-center justify-center p-6 min-h-[500px] relative overflow-hidden rounded-[40px] glass page-transition">
      <div className="absolute top-0 right-0 w-40 h-40 bg-gold-primary/5 blur-[80px] rounded-full" />
      
      <div className="relative z-10 flex flex-col items-center w-full">
        <div className="mb-12 text-center">
          <h2 className="text-2xl font-bold text-white">
            {isAr ? 'اتجاه القبلة' : 'Qibla Direction'}
          </h2>
          <p className="text-[10px] text-gold-soft font-bold uppercase tracking-[0.2em] opacity-40 mt-1">
            {isAr ? 'دقة البوصلة الرقمية' : 'Digital Compass Accuracy'}
          </p>
        </div>
        
        <div className="relative w-72 h-72 flex items-center justify-center transition-transform duration-500 ease-out"
             style={{ transform: `rotate(${-heading}deg)` }}>
          
          {/* Compass Ring */}
          <div className="absolute inset-0 border-2 border-white/5 rounded-full shadow-inner shadow-black/40">
              <div className="absolute top-4 left-1/2 -translate-x-1/2 font-bold text-white/10 text-sm">N</div>
              <div className="absolute bottom-4 left-1/2 -translate-x-1/2 font-bold text-white/5 text-sm">S</div>
              <div className="absolute left-4 top-1/2 -translate-y-1/2 font-bold text-white/5 text-sm">W</div>
              <div className="absolute right-4 top-1/2 -translate-y-1/2 font-bold text-white/5 text-sm">E</div>
          </div>

          {/* Qibla Indicator */}
          <div className="absolute w-full h-full flex items-center justify-center"
               style={{ transform: `rotate(${qiblaAngle}deg)` }}>
            <div className="absolute top-[-30px] flex flex-col items-center">
              <div className="w-16 h-16 bg-gradient-to-br from-gold-primary to-[#B8860B] rounded-2xl shadow-[0_0_35px_rgba(212,175,55,0.4)] flex items-center justify-center text-white text-2xl font-bold border border-white/20 animate-pulse">
                 🕋
              </div>
              <div className="w-1.5 h-24 bg-gradient-to-b from-gold-primary/80 to-transparent mt-1 rounded-full shadow-lg" />
            </div>
          </div>

          <div className="z-10 w-3 h-3 bg-white rounded-full shadow-[0_0_15px_white] ring-4 ring-white/5" />
        </div>

        <div className="mt-16 flex flex-col items-center gap-4 w-full">
          <div className="text-5xl font-mono font-bold text-gold-primary drop-shadow-[0_0_10px_rgba(212,175,55,0.3)]">
            {Math.round(qiblaAngle)}°
          </div>
          <p className="text-[10px] text-white/40 font-bold uppercase tracking-[0.2em]">
            {isAr ? 'درجة الانحراف عن الشمال' : 'Degrees from North'}
          </p>
        </div>
      </div>

      <div className="mt-12 glass px-6 py-3 rounded-full border-white/5">
        <p className="text-[9px] text-white/30 font-bold uppercase tracking-[0.2em] text-center">
          {isAr ? 'يرجى إبقاء الهاتف في وضع أفقي ومعايرة الحساسات' : 'Keep device flat and calibrate sensors if needed'}
        </p>
      </div>
    </div>
  );
};

export default QiblaCompass;
