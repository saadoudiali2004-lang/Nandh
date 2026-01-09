
import React, { useState, useEffect } from 'react';
import { GoogleGenAI } from "@google/genai";
import { Language } from '../types';
import { MosqueIcon } from './Icons';

interface Mosque {
  title: string;
  uri: string;
}

const MosqueLocator: React.FC<{ lat: number, lon: number, lang: Language }> = ({ lat, lon, lang }) => {
  const [mosques, setMosques] = useState<Mosque[]>([]);
  const [loading, setLoading] = useState(false);
  const isAr = lang === 'ar';

  const findMosques = async () => {
    if (loading || !lat || !lon) return;
    setLoading(true);
    setMosques([]);
    
    try {
      const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
      const response = await ai.models.generateContent({
        model: "gemini-2.5-flash",
        contents: isAr 
          ? `أنا في الموقع (lat: ${lat}, lon: ${lon}). ابحث عن أقرب 5 مساجد واعرضها كقائمة بأسماء المساجد وروابط خرائط جوجل المباشرة.`
          : `I am at (lat: ${lat}, lon: ${lon}). Find the 5 nearest mosques with their names and Google Maps links.`,
        config: {
          tools: [{ googleMaps: {} }, { googleSearch: {} }],
          toolConfig: {
            retrievalConfig: { latLng: { latitude: lat, longitude: lon } }
          }
        }
      });

      // استخراج البيانات من groundingChunks
      const chunks = response.candidates?.[0]?.groundingMetadata?.groundingChunks || [];
      const extracted: Mosque[] = [];
      
      chunks.forEach((chunk: any) => {
        if (chunk.maps) {
          extracted.push({
            title: chunk.maps.title || (isAr ? "مسجد بالقرب منك" : "Nearby Mosque"),
            uri: chunk.maps.uri
          });
        }
      });

      // إذا لم تنجح الـ chunks، نحاول استخراج الروابط من النص (كملاذ أخير)
      if (extracted.length === 0 && response.text) {
        const urlRegex = /(https:\/\/www\.google\.com\/maps\/place\/[^ \n]+)/g;
        const matches = response.text.match(urlRegex);
        if (matches) {
          matches.slice(0, 5).forEach((url, idx) => {
            extracted.push({ title: `${isAr ? 'مسجد' : 'Mosque'} ${idx + 1}`, uri: url });
          });
        }
      }

      setMosques(extracted);
    } catch (err) {
      console.error("Maps search failed", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    findMosques();
  }, [lat, lon]);

  return (
    <div className="space-y-6 pb-10 page-transition">
      <div className="flex justify-between items-center px-2">
        <div>
          <h2 className="text-xl font-bold text-white">{isAr ? 'بيوت الله القريبة' : 'Nearby Mosques'}</h2>
          <p className="text-[10px] text-gold-primary/40 font-bold uppercase tracking-widest">{isAr ? 'تحديد دقيق عبر الخرائط' : 'AI-Powered Detection'}</p>
        </div>
        <button 
          onClick={findMosques} 
          disabled={loading}
          className="w-12 h-12 rounded-2xl glass flex items-center justify-center text-gold-primary border-white/5 active:scale-90 transition-all shadow-lg"
        >
          <svg className={`w-5 h-5 ${loading ? 'animate-spin' : ''}`} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
            <path d="M23 4v6h-6M20.49 15a9 9 0 1 1-2.12-9.36L23 10" />
          </svg>
        </button>
      </div>

      <div className="grid gap-4">
        {loading ? (
          [1, 2, 3].map(i => <div key={i} className="glass h-24 rounded-[32px] animate-pulse relative overflow-hidden border-white/5"><div className="absolute inset-0 shimmer opacity-20" /></div>)
        ) : mosques.length > 0 ? (
          mosques.map((m, i) => (
            <a key={i} href={m.uri} target="_blank" rel="noopener noreferrer" className="glass p-6 rounded-[32px] flex items-center justify-between group hover:bg-white/[0.04] transition-all border-white/5 active:scale-[0.98] premium-shadow">
              <div className="flex items-center gap-5">
                <div className="w-14 h-14 rounded-2xl bg-white/5 flex items-center justify-center text-gold-primary group-hover:scale-110 transition-all duration-300"><MosqueIcon className="w-8 h-8" /></div>
                <div>
                  <h3 className="font-bold text-white group-hover:text-gold-soft transition-colors line-clamp-1 max-w-[150px]">{m.title}</h3>
                  <p className="text-[9px] font-bold text-emerald-500 uppercase tracking-widest mt-1 opacity-70">{isAr ? 'فتح الموقع المباشر' : 'Open in Maps'}</p>
                </div>
              </div>
              <div className="w-10 h-10 rounded-full bg-gold-primary text-[#011612] flex items-center justify-center shadow-xl group-hover:translate-x-1 transition-transform rtl:group-hover:-translate-x-1">
                <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3"><path d="M5 12h14M12 5l7 7-7 7"/></svg>
              </div>
            </a>
          ))
        ) : (
          <div className="glass p-16 rounded-[48px] text-center border-dashed border-white/10 flex flex-col items-center">
            <div className="w-20 h-20 bg-white/5 rounded-full flex items-center justify-center mb-6"><MosqueIcon className="w-10 h-10 text-white/10" /></div>
            <h3 className="text-white/40 font-bold text-sm mb-2">{isAr ? 'لا توجد نتائج حالياً' : 'No Nearby Mosques Found'}</h3>
            <button onClick={findMosques} className="btn-interact px-6 py-2 rounded-full border border-gold-primary/30 text-gold-primary text-[10px] font-bold uppercase tracking-widest hover:bg-gold-primary hover:text-black transition-all">{isAr ? 'إعادة البحث' : 'Retry Search'}</button>
          </div>
        )}
      </div>
    </div>
  );
};

export default MosqueLocator;
