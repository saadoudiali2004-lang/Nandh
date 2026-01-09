
import React from 'react';
import { HijriDate, Language } from '../types';

interface Props {
  hijri: HijriDate;
  lang: Language;
}

const HijriCalendar: React.FC<Props> = ({ hijri, lang }) => {
  const isAr = lang === 'ar';
  
  return (
    <div className="glass p-8 rounded-[48px] border-white/5 relative overflow-hidden">
      <div className="flex justify-between items-start mb-8">
        <div>
          <h2 className="text-4xl font-amiri font-bold text-white">{hijri.day}</h2>
          <p className="text-md font-bold text-gold-primary opacity-80">{hijri.month[isAr ? 'ar' : 'en']}</p>
          <p className="text-[10px] font-bold text-white/20 uppercase tracking-widest mt-1">{hijri.year} AH</p>
        </div>
        <div className="text-right">
           <span className="text-[9px] font-bold px-4 py-1.5 rounded-full glass border border-gold-primary/20 text-gold-primary uppercase tracking-widest">
              {hijri.weekday[isAr ? 'ar' : 'en']}
           </span>
        </div>
      </div>

      <div className="grid grid-cols-7 gap-2 mb-8">
        {['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((d, i) => (
          <div key={i} className="text-center text-[9px] font-bold text-white/10 uppercase">{d}</div>
        ))}
        {Array.from({ length: 30 }).map((_, i) => {
          const d = i + 1;
          const isToday = d === parseInt(hijri.day);
          return (
            <div key={i} className={`aspect-square flex items-center justify-center rounded-xl text-[10px] font-bold transition-all ${isToday ? 'bg-gold-primary text-[#011612] shadow-[0_0_15px_rgba(212,175,55,0.3)] scale-110' : 'text-white/20 hover:text-white/40'}`}>
              {d}
            </div>
          );
        })}
      </div>

      <div className="p-4 rounded-[24px] bg-white/[0.02] border border-white/[0.03]">
         <p className="text-[9px] font-bold uppercase tracking-widest text-gold-primary/40 mb-1">
            {isAr ? 'المناسبة القادمة' : 'Upcoming'}
         </p>
         <p className="text-xs font-bold text-white/80">
            {isAr ? 'يوم الجمعة المبارك' : 'Blessed Friday'}
         </p>
      </div>
    </div>
  );
};

export default HijriCalendar;
