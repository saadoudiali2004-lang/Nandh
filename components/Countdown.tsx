
import React, { useState, useEffect } from 'react';
import { getNextPrayer } from '../services/prayerService';
import { Language } from '../types';

interface Props {
  timings: any;
  lang: Language;
}

const Countdown: React.FC<Props> = ({ timings, lang }) => {
  const [timeLeft, setTimeLeft] = useState<{ h: number; m: number; s: number } | null>(null);
  const [next, setNext] = useState<{ name: string; time: Date } | null>(null);

  useEffect(() => {
    const update = () => {
      const nextPrayer = getNextPrayer(timings);
      setNext(nextPrayer);
      
      const diff = nextPrayer.time.getTime() - new Date().getTime();
      const h = Math.max(0, Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60)));
      const m = Math.max(0, Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60)));
      const s = Math.max(0, Math.floor((diff % (1000 * 60)) / 1000));
      
      setTimeLeft({ h, m, s });
    };

    update();
    const interval = setInterval(update, 1000);
    return () => clearInterval(interval);
  }, [timings]);

  if (!timeLeft || !next) return null;

  const prayerNames: Record<string, { ar: string; en: string }> = {
    Fajr: { ar: 'الفجر', en: 'Fajr' },
    Sunrise: { ar: 'الشروق', en: 'Sunrise' },
    Dhuhr: { ar: 'الظهر', en: 'Dhuhr' },
    Asr: { ar: 'العصر', en: 'Asr' },
    Maghrib: { ar: 'المغرب', en: 'Maghrib' },
    Isha: { ar: 'العشاء', en: 'Isha' }
  };

  return (
    <div className="text-center relative py-6">
      <div className="mb-2">
        <span className="text-[10px] font-bold text-gold-primary uppercase tracking-[0.3em] opacity-80">
          {lang === 'ar' ? 'الوقت المتبقي لـ' : 'Countdown to'}
        </span>
        <h2 className="text-4xl font-amiri font-bold text-white mt-1 drop-shadow-lg">
          {prayerNames[next.name][lang]}
        </h2>
      </div>
      
      <div className="flex justify-center items-center gap-6 mt-6">
        {[
          { val: timeLeft.h, label: lang === 'ar' ? 'ساعة' : 'Hrs' },
          { val: timeLeft.m, label: lang === 'ar' ? 'دقيقة' : 'Min' },
          { val: timeLeft.s, label: lang === 'ar' ? 'ثانية' : 'Sec' }
        ].map((item, idx) => (
          <React.Fragment key={idx}>
            <div className="flex flex-col items-center">
              <span className="text-4xl font-bold font-mono text-white tracking-tighter">
                {String(item.val).padStart(2, '0')}
              </span>
              <span className="text-[9px] font-bold uppercase tracking-widest text-white/30 mt-1">
                {item.label}
              </span>
            </div>
            {idx < 2 && <span className="text-2xl font-light text-white/10 pb-4">:</span>}
          </React.Fragment>
        ))}
      </div>
    </div>
  );
};

export default Countdown;
