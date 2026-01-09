
import React, { useState, useEffect } from 'react';
import { AppSettings, Language } from '../types';
import { GoogleGenAI } from "@google/genai";
import { Link } from 'react-router-dom';
import { MosqueIcon, SparklesIcon } from './Icons';

interface Props {
  settings: AppSettings;
  setSettings: React.Dispatch<React.SetStateAction<AppSettings>>;
  lang: Language;
}

const Dashboard: React.FC<Props> = ({ settings, setSettings, lang }) => {
  const [reflection, setReflection] = useState<string>('');
  const [loadingReflection, setLoadingReflection] = useState(false);
  const isAr = lang === 'ar';
  
  const today = new Date().toDateString();
  const todayCount = settings.prayerLog[today]?.length || 0;

  useEffect(() => {
    const fetchReflection = async () => {
      setLoadingReflection(true);
      try {
        const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
        const response = await ai.models.generateContent({
          model: 'gemini-3-flash-preview',
          contents: `Provide a short Islamic daily wisdom. Language: ${lang}.`,
        });
        setReflection(response.text || '');
      } catch (e) {
        setReflection(isAr ? "الصلاة نور وبرهان." : "Prayer is light.");
      } finally {
        setLoadingReflection(false);
      }
    };
    fetchReflection();
  }, [lang]);

  const toggleTraveler = () => {
    setSettings(prev => ({ ...prev, travelerMode: !prev.travelerMode }));
  };

  return (
    <div className="space-y-6">
      {/* Traveler Mode Card */}
      {settings.travelerMode && (
        <div className="p-6 rounded-[32px] bg-blue-500/10 border border-blue-500/20 relative overflow-hidden animate-in slide-in-from-top duration-500">
          <div className="absolute -right-4 -top-4 w-24 h-24 bg-blue-500/10 blur-2xl rounded-full" />
          <div className="flex justify-between items-start mb-4">
             <div>
                <h3 className="text-sm font-bold text-blue-400">{isAr ? 'تنبيه المسافر' : 'Traveler Alert'}</h3>
                <p className="text-[10px] text-blue-300/60 mt-1 leading-relaxed">
                  {isAr ? 'يجوز لك قصر الصلاة وجمعها. استشر المساعد الذكي للمزيد.' : 'You can shorten and combine prayers. Ask AI for guidance.'}
                </p>
             </div>
             <button onClick={toggleTraveler} className="text-[10px] font-bold text-blue-400/40 uppercase tracking-widest">{isAr ? 'إلغاء' : 'Cancel'}</button>
          </div>
          <Link to="/assistant" className="w-full p-3 rounded-2xl bg-blue-500/20 text-blue-400 text-[10px] font-bold uppercase tracking-widest text-center block">
             {isAr ? 'دليل صلاة المسافر' : 'Traveler Prayer Guide'}
          </Link>
        </div>
      )}

      {/* AI Reflection Card */}
      <div className="glass p-6 rounded-[32px] border-gold-primary/10 relative overflow-hidden group">
        <div className="absolute top-0 right-0 w-24 h-24 bg-gold-primary/5 blur-[40px] rounded-full" />
        <div className="flex items-center gap-2 mb-3">
          <SparklesIcon className="w-4 h-4 text-gold-primary animate-pulse" />
          <span className="text-[10px] font-bold text-gold-primary uppercase tracking-widest">{isAr ? 'خاطرة نبض' : 'Nabd Reflection'}</span>
        </div>
        <p className="text-sm font-amiri text-white/90 leading-relaxed italic">
          {loadingReflection ? '...' : `"${reflection}"`}
        </p>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <Link to="/mosques" className="glass p-6 rounded-[32px] flex flex-col items-center justify-center gap-3 group active:scale-95 transition-all border-white/5">
          <div className="w-12 h-12 rounded-2xl bg-white/5 flex items-center justify-center text-gold-primary group-hover:bg-gold-primary group-hover:text-[#011612] transition-all">
            <MosqueIcon className="w-6 h-6" />
          </div>
          <p className="text-[10px] font-bold text-white uppercase tracking-widest">{isAr ? 'المساجد' : 'Masajid'}</p>
        </Link>
        <div className="bg-gold-primary/10 border border-gold-primary/20 p-6 rounded-[32px] text-center">
          <p className="text-4xl font-mono font-bold text-gold-primary mb-1">{todayCount}/5</p>
          <p className="text-[9px] font-bold text-gold-primary/60 uppercase tracking-widest">{isAr ? 'اليوم' : 'Today'}</p>
        </div>
      </div>

      <div className="glass p-8 rounded-[40px] border-white/5">
        <h3 className="text-[10px] font-bold text-white/40 uppercase tracking-[0.2em] mb-8 text-center">
          {isAr ? 'المداومة الأسبوعية' : 'Weekly Consistency'}
        </h3>
        <div className="flex justify-between items-end h-24 px-2">
          {['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((day, i) => {
            const h = 20 + (Math.random() * 80); 
            return (
              <div key={i} className="flex flex-col items-center gap-3">
                <div className="w-1.5 bg-white/5 rounded-full relative h-16 overflow-hidden">
                  <div 
                    className="absolute bottom-0 left-0 w-full bg-gold-primary rounded-full transition-all duration-1000 shadow-[0_0_10px_rgba(212,175,55,0.4)]" 
                    style={{ height: `${h}%` }}
                  ></div>
                </div>
                <span className="text-[10px] font-bold text-white/20">{day}</span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
