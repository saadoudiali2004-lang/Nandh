
import React from 'react';
import { Language } from '../types';
import { SparklesIcon, MosqueIcon, BookIcon } from './Icons';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  lang: Language;
  streak: number;
}

const AchievementsModal: React.FC<Props> = ({ isOpen, onClose, lang, streak }) => {
  if (!isOpen) return null;

  const isAr = lang === 'ar';

  const achievements = [
    {
      title: isAr ? "المصلي المثابر" : "Consistent Prayer",
      desc: isAr ? `أتممت صلواتك لـ ${streak} أيام متتالية` : `${streak} days prayer streak`,
      icon: <MosqueIcon className="w-6 h-6" />,
      progress: Math.min(100, (streak / 7) * 100)
    },
    {
      title: isAr ? "قارئ القرآن" : "Quran Reader",
      desc: isAr ? "قرأت 10 صفحات هذا الأسبوع" : "Read 10 pages this week",
      icon: <BookIcon className="w-6 h-6" />,
      progress: 45
    },
    {
      title: isAr ? "مستكشف نبض" : "Nabd Explorer",
      desc: isAr ? "استخدمت المساعد الذكي 20 مرة" : "Used AI assistant 20 times",
      icon: <SparklesIcon className="w-6 h-6" />,
      progress: 100
    }
  ];

  const emailSubject = encodeURIComponent(isAr ? "طلب دعم فني - تطبيق نبض" : "Support Request - Nabd App");
  const emailBody = encodeURIComponent(isAr ? "السلام عليكم، أحتاج للمساعدة في..." : "Salam, I need help with...");
  const mailtoUrl = `mailto:companysaadoudi@gmail.com?subject=${emailSubject}&body=${emailBody}`;

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-6 animate-in fade-in duration-300">
      <div className="absolute inset-0 bg-black/60 backdrop-blur-md" onClick={onClose} />
      
      <div className="relative w-full max-w-sm glass rounded-[48px] overflow-hidden border-white/10 flex flex-col premium-shadow animate-in zoom-in-95 duration-300">
        <div className="p-8 text-center relative overflow-hidden">
          <div className="absolute top-0 right-0 w-32 h-32 bg-gold-primary/10 blur-[50px] rounded-full" />
          <h2 className="text-2xl font-bold text-white mb-1">{isAr ? 'إنجازاتك' : 'Your Achievements'}</h2>
          <p className="text-[10px] text-gold-primary font-bold uppercase tracking-[0.2em]">{isAr ? 'رحلتك الإيمانية مع نبض' : 'Your Spiritual Journey'}</p>
        </div>

        <div className="flex-1 overflow-y-auto px-8 pb-8 space-y-6 custom-scrollbar">
          {achievements.map((item, i) => (
            <div key={i} className="glass p-5 rounded-[28px] border-white/5 group hover:bg-white/[0.04] transition-all">
              <div className="flex items-center gap-4 mb-3">
                <div className="w-10 h-10 rounded-xl bg-gold-primary/10 flex items-center justify-center text-gold-primary">
                  {item.icon}
                </div>
                <div>
                  <h4 className="text-sm font-bold text-white">{item.title}</h4>
                  <p className="text-[10px] text-white/40">{item.desc}</p>
                </div>
              </div>
              <div className="h-1.5 bg-white/5 rounded-full overflow-hidden">
                <div 
                  className="h-full bg-gold-primary shadow-[0_0_10px_rgba(212,175,55,0.4)] transition-all duration-1000"
                  style={{ width: `${item.progress}%` }}
                />
              </div>
            </div>
          ))}
        </div>

        <div className="p-8 bg-white/[0.02] border-t border-white/5">
          <p className="text-[9px] text-white/30 font-bold uppercase tracking-widest text-center mb-4">
            {isAr ? 'هل تحتاج مساعدة؟' : 'Need help?'}
          </p>
          <a 
            href={mailtoUrl}
            className="flex items-center justify-center gap-2 p-4 glass rounded-2xl border-white/10 text-gold-primary hover:bg-gold-primary hover:text-black transition-all group active:scale-95"
          >
            <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z" />
              <polyline points="22,6 12,13 2,6" />
            </svg>
            <span className="text-xs font-bold font-mono">companysaadoudi@gmail.com</span>
          </a>
          
          <button 
            onClick={onClose}
            className="w-full mt-6 text-[10px] font-bold text-white/20 uppercase tracking-[0.3em] hover:text-white/40 transition-colors"
          >
            {isAr ? 'إغلاق' : 'Close'}
          </button>
        </div>
      </div>
    </div>
  );
};

export default AchievementsModal;
