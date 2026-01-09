
import React, { useState } from 'react';
import { ATHKAR } from '../constants';
import { Language } from '../types';

const AthkarView: React.FC<{ lang: Language }> = ({ lang }) => {
  const [index, setIndex] = useState(0);
  const [count, setCount] = useState(0);
  const isAr = lang === 'ar';

  const nextThikr = () => {
    setCount(0);
    setIndex((index + 1) % ATHKAR.length);
  };

  return (
    <div className="page-transition space-y-8 pb-10">
      <div className="text-center">
        <h2 className="text-2xl font-bold text-white mb-2">{isAr ? 'الأذكار اليومية' : 'Daily Athkar'}</h2>
        <p className="text-[10px] text-gold-primary font-bold uppercase tracking-[0.2em] opacity-60">
          {isAr ? 'طمأنينة لقلبك' : 'Peace for your heart'}
        </p>
      </div>

      <div className="glass p-10 rounded-[40px] premium-shadow relative overflow-hidden min-h-[300px] flex flex-col items-center justify-center text-center">
        <div className="absolute top-0 right-0 w-32 h-32 bg-gold-primary/5 blur-[60px] rounded-full" />
        
        <p className="font-amiri text-3xl text-white leading-relaxed mb-8">
          {ATHKAR[index].ar}
        </p>
        <p className="text-xs text-white/40 mb-10 px-6">
          {ATHKAR[index].en}
        </p>

        <div className="flex flex-col items-center gap-6">
          <button 
            onClick={() => setCount(c => c + 1)}
            className="w-24 h-24 rounded-full border-2 border-gold-primary/20 flex items-center justify-center relative group active:scale-95 transition-all"
          >
            <div className="absolute inset-2 bg-gold-primary/5 rounded-full group-hover:bg-gold-primary/10 transition-colors" />
            <span className="text-3xl font-mono font-bold text-gold-primary">{count}</span>
          </button>

          <button 
            onClick={nextThikr}
            className="text-[10px] font-bold text-white/20 uppercase tracking-widest hover:text-gold-primary transition-colors"
          >
            {isAr ? 'الذكر التالي' : 'Next Thikr'} →
          </button>
        </div>
      </div>
    </div>
  );
};

export default AthkarView;
