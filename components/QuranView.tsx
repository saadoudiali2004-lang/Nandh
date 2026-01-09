
import React, { useState, useEffect } from 'react';
import { Language } from '../types';
import { GoogleGenAI, Type } from "@google/genai";

interface Surah {
  number: number;
  name: string;
  englishName: string;
  numberOfAyahs: number;
  revelationType: string;
}

interface Ayah {
  number: number;
  text: string;
  numberInSurah: number;
  surah?: Surah;
}

interface Props {
  lang: Language;
}

const SearchIcon = ({ className }: { className?: string }) => (
  <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
    <circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/>
  </svg>
);

const BackIcon = ({ className }: { className?: string }) => (
  <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
    <path d="m15 18-6-6 6-6"/>
  </svg>
);

const QuranView: React.FC<Props> = ({ lang }) => {
  const [surahs, setSurahs] = useState<Surah[]>([]);
  const [selectedSurah, setSelectedSurah] = useState<number | null>(null);
  const [ayahs, setAyahs] = useState<Ayah[]>([]);
  const [edition, setEdition] = useState<string>('quran-uthmani');
  const [loading, setLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<Ayah[]>([]);
  const [searching, setSearching] = useState(false);

  const isAr = lang === 'ar';

  useEffect(() => {
    fetch('https://api.alquran.cloud/v1/surah')
      .then(res => res.json())
      .then(data => setSurahs(data.data));
  }, []);

  useEffect(() => {
    if (selectedSurah) {
      setLoading(true);
      fetch(`https://api.alquran.cloud/v1/surah/${selectedSurah}/${edition}`)
        .then(res => res.json())
        .then(data => {
          setAyahs(data.data.ayahs);
          setLoading(false);
          window.scrollTo(0, 0);
        });
    }
  }, [selectedSurah, edition]);

  const handleSemanticSearch = async () => {
    if (!searchQuery.trim()) return;
    setSearching(true);
    setSearchResults([]);

    try {
      // Use gemini-3-pro-preview for complex reasoning tasks like Quranic semantic search
      const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
      const response = await ai.models.generateContent({
        model: "gemini-3-pro-preview",
        contents: `بصفتك خبير في القرآن الكريم، ابحث عن الآيات المتعلقة بهذا الموضوع: "${searchQuery}". 
        أرجع النتيجة بصيغة JSON فقط كقائمة من الكائنات تحتوي على رقم السورة (surah) ورقم الآية (ayah). 
        مثال: [{"surah": 1, "ayah": 1}]`,
        config: {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                surah: { type: Type.INTEGER },
                ayah: { type: Type.INTEGER }
              },
              required: ["surah", "ayah"]
            }
          }
        }
      });

      // Extract and trim the text response before parsing as JSON to avoid hidden character issues
      const jsonStr = response.text.trim();
      const parsed = JSON.parse(jsonStr);
      const fetchedAyahs = await Promise.all(parsed.slice(0, 5).map(async (item: any) => {
        const res = await fetch(`https://api.alquran.cloud/v1/ayah/${item.surah}:${item.ayah}/quran-uthmani`);
        const data = await res.json();
        return { ...data.data, surah: data.data.surah };
      }));

      setSearchResults(fetchedAyahs);
    } catch (error) {
      console.error("Semantic search failed", error);
    } finally {
      setSearching(false);
    }
  };

  if (selectedSurah && ayahs.length > 0) {
    const currentSurah = surahs.find(s => s.number === selectedSurah);
    return (
      <div className="page-transition">
        <button 
          onClick={() => setSelectedSurah(null)} 
          className="mb-8 btn-interact flex items-center gap-2 text-gold-primary font-bold glass px-5 py-3 rounded-2xl"
        >
          <BackIcon className={`w-5 h-5 ${isAr ? 'rotate-180' : ''}`} />
          <span>{isAr ? 'الفهرس' : 'Back to Index'}</span>
        </button>

        <div className="glass rounded-[32px] p-8 premium-shadow mb-10">
          <div className="text-center mb-10">
            <h2 className="text-4xl font-amiri font-bold text-white mb-2">{currentSurah?.name}</h2>
            <p className="text-[10px] font-bold text-gold-primary uppercase tracking-[0.3em] opacity-60">
              {currentSurah?.revelationType === 'Meccan' ? (isAr ? 'مكية' : 'Meccan') : (isAr ? 'مدنية' : 'Medinan')} • {currentSurah?.numberOfAyahs} {isAr ? 'آية' : 'Ayahs'}
            </p>
            
            <div className="mt-8 flex justify-center gap-2 p-1.5 bg-white/5 rounded-2xl w-max mx-auto">
              {[
                { id: 'quran-uthmani', label: isAr ? 'حفص' : 'Hafs' }, 
                { id: 'quran-tajweed', label: isAr ? 'تجويد' : 'Tajweed' }, 
                { id: 'en.sahih', label: 'English' }
              ].map(ed => (
                <button 
                  key={ed.id} 
                  onClick={() => setEdition(ed.id)} 
                  className={`px-5 py-2 rounded-xl text-[10px] font-bold uppercase transition-all ${edition === ed.id ? 'bg-gold-primary text-[#011612] shadow-lg' : 'text-white/40 hover:text-white/60'}`}
                >
                  {ed.label}
                </button>
              ))}
            </div>
          </div>

          {loading ? (
            <div className="py-20 flex flex-col items-center gap-4">
              <div className="w-8 h-8 border-2 border-gold-primary/20 border-t-gold-primary rounded-full animate-spin"></div>
              <p className="text-[10px] font-bold text-gold-primary animate-pulse">{isAr ? 'جاري التحميل...' : 'Loading...'}</p>
            </div>
          ) : (
            <div className={`space-y-8 ${edition === 'en.sahih' ? 'text-left' : 'text-right'}`}>
              <div className="leading-[2.8] text-2xl font-amiri text-white/90">
                {ayahs.map(ayah => (
                  <span key={ayah.number} className="inline">
                    {ayah.text} 
                    <span className="inline-flex items-center justify-center w-8 h-8 rounded-full border border-gold-primary/20 text-[10px] mx-3 font-sans text-gold-primary font-bold">
                      {ayah.numberInSurah}
                    </span>
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="page-transition pb-10 space-y-8">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold text-white">{isAr ? 'القرآن الكريم' : 'The Holy Quran'}</h2>
      </div>

      {/* Premium AI Search Bar */}
      <div className="relative group">
        <div className="absolute -inset-1 bg-gold-primary/10 rounded-[28px] blur opacity-25 group-focus-within:opacity-50 transition-opacity"></div>
        <input 
          type="text" 
          placeholder={isAr ? "البحث بالمعنى (مثلاً: آيات الصبر)..." : "Search by meaning..."} 
          className="relative w-full p-5 pl-14 pr-6 rounded-[24px] glass border-white/5 focus:border-gold-primary/40 focus:ring-0 text-white placeholder-white/20 font-amiri text-lg outline-none transition-all"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && handleSemanticSearch()}
        />
        <button 
          onClick={handleSemanticSearch}
          className="btn-interact absolute left-3 top-1/2 -translate-y-1/2 w-11 h-11 bg-gold-primary text-[#011612] rounded-2xl flex items-center justify-center shadow-lg hover:brightness-110"
        >
          {searching ? (
            <div className="w-4 h-4 border-2 border-[#011612] border-t-transparent rounded-full animate-spin"></div>
          ) : (
            <SearchIcon className="w-5 h-5" />
          )}
        </button>
      </div>

      {/* AI Search Results Section */}
      {searchResults.length > 0 && (
        <div className="space-y-4 animate-in slide-in-from-top-2 duration-500">
          <div className="flex justify-between items-center px-2">
            <h3 className="text-[10px] font-bold text-gold-primary uppercase tracking-[0.2em]">{isAr ? 'نتائج البحث الذكي' : 'AI Search Insights'}</h3>
            <button onClick={() => setSearchResults([])} className="text-[9px] font-bold text-white/30 uppercase hover:text-white/50">{isAr ? 'مسح' : 'Clear'}</button>
          </div>
          {searchResults.map((ayah, i) => (
            <div key={i} className="glass p-6 rounded-[28px] border-gold-primary/10 hover:border-gold-primary/30 transition-all">
               <p className="font-amiri text-xl text-white/90 leading-loose mb-4 italic">"{ayah.text}"</p>
               <div className="flex items-center gap-3">
                 <div className="h-[1px] flex-1 bg-white/5"></div>
                 <p className="text-[10px] font-bold text-gold-soft uppercase tracking-widest">[{ayah.surah?.name} • {ayah.numberInSurah}]</p>
               </div>
            </div>
          ))}
        </div>
      )}

      {/* Surah List */}
      <div className="grid grid-cols-1 gap-3">
        {surahs.map(surah => (
          <button 
            key={surah.number} 
            onClick={() => setSelectedSurah(surah.number)} 
            className="btn-interact glass p-5 rounded-[24px] border-white/[0.03] flex items-center justify-between hover:bg-white/[0.06] active:scale-[0.98] transition-all group"
          >
            <div className="flex items-center gap-5">
              <div className="w-12 h-12 rounded-2xl bg-white/5 flex items-center justify-center text-gold-primary font-bold group-hover:bg-gold-primary group-hover:text-[#011612] transition-colors duration-500 border border-white/5">
                {surah.number}
              </div>
              <div className="text-right">
                <p className="font-bold text-white text-lg group-hover:text-gold-soft transition-colors">{isAr ? surah.name : surah.englishName}</p>
                <p className="text-[9px] text-white/30 uppercase font-bold tracking-widest">{surah.numberOfAyahs} {isAr ? 'آية' : 'Ayahs'}</p>
              </div>
            </div>
            <div className="w-8 h-8 rounded-full flex items-center justify-center text-white/10 group-hover:text-gold-primary group-hover:translate-x-1 transition-all">
              <svg className={`w-5 h-5 ${isAr ? 'rotate-180' : ''}`} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                <path d="M9 18l6-6-6-6"/>
              </svg>
            </div>
          </button>
        ))}
      </div>
    </div>
  );
};

export default QuranView;
