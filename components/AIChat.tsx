
import React, { useState, useRef, useEffect } from 'react';
import { GoogleGenAI } from "@google/genai";
import { Language } from '../types';
import { SparklesIcon } from './Icons';

interface Message {
  role: 'user' | 'ai';
  text: string;
}

interface Props {
  lang: Language;
  timings?: any;
}

const AIChat: React.FC<Props> = ({ lang, timings }) => {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [isListening, setIsListening] = useState(false);
  
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const isAr = lang === 'ar';

  // التمرير التلقائي لآخر رسالة
  const scrollToBottom = () => {
    if (messagesEndRef.current) {
      messagesEndRef.current.scrollIntoView({ behavior: "smooth" });
    }
  };

  // تمرير عند كل تحديث للرسائل
  useEffect(() => {
    scrollToBottom();
  }, [messages, loading]);

  const startVoiceAssistant = () => {
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRecognition) {
      alert(isAr ? "متصفحك لا يدعم التعرف على الصوت." : "Speech recognition is not supported.");
      return;
    }

    const recognition = new SpeechRecognition();
    recognition.lang = isAr ? 'ar-SA' : 'en-US';
    recognition.onstart = () => setIsListening(true);
    recognition.onend = () => setIsListening(false);
    recognition.onresult = (event: any) => {
      const transcript = event.results[0][0].transcript;
      if (transcript) {
        setInput(transcript);
        sendMessage(transcript);
      }
    };
    recognition.start();
  };

  const sendMessage = async (textOverride?: string) => {
    const textToSend = (textOverride || input).trim();
    if (!textToSend || loading) return;
    
    // إضافة الرسالة فوراً وتصفير الإدخال
    const newUserMsg: Message = { role: 'user', text: textToSend };
    setMessages(prev => [...prev, newUserMsg]);
    setInput('');
    setLoading(true);

    try {
      // إنشاء نسخة جديدة من المحرك لضمان استخدام المفتاح الصحيح
      const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
      const response = await ai.models.generateContent({
        model: 'gemini-3-flash-preview',
        contents: textToSend,
        config: {
          systemInstruction: `أنت "نبض AI"، مساعد إسلامي ذكي. 
          التطبيق: نبض (Nabd). 
          اللغة: ${isAr ? 'العربية' : 'English'}.
          المهمة: مساعدة المستخدم في أمور دينه ودنياه بوقار وأدب.`,
          temperature: 0.7,
        }
      });

      const aiText = response.text || (isAr ? "عذراً، لم أتمكن من الرد." : "Sorry, I couldn't respond.");
      setMessages(prev => [...prev, { role: 'ai', text: aiText }]);
    } catch (err) {
      console.error("Gemini Error:", err);
      setMessages(prev => [...prev, { role: 'ai', text: isAr ? "حدث خطأ في الاتصال بالمساعد." : "Connection error with AI." }]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex flex-col flex-1 min-h-0 bg-transparent">
      {/* رأس المحادثة */}
      <div className="text-center pb-4 border-b border-white/5 mb-4">
        <h2 className="text-xl font-bold text-white flex items-center justify-center gap-2">
          <SparklesIcon className="w-5 h-5 text-gold-primary" />
          {isAr ? 'مساعد نبض الذكي' : 'Nabd AI Assistant'}
        </h2>
      </div>

      {/* منطقة الرسائل - تأكد من أنها تأخذ كل المساحة المتاحة */}
      <div className="flex-1 overflow-y-auto px-1 space-y-4 mb-4 scrollbar-hide">
        {messages.length === 0 && (
          <div className="h-full flex flex-col items-center justify-center text-center opacity-30 py-10">
            <SparklesIcon className="w-10 h-10 text-gold-primary mb-4" />
            <p className="text-xs font-bold whitespace-pre-line">
              {isAr ? 'كيف يمكنني مساعدتك اليوم؟\nاسأل عن الفقه، القرآن، أو الأذكار.' : 'How can I help you today?\nAsk about Fiqh, Quran, or Athkar.'}
            </p>
          </div>
        )}

        {messages.map((m, i) => (
          <div 
            key={i} 
            className={`flex w-full ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}
          >
            <div className={`max-w-[85%] px-5 py-3.5 rounded-[24px] text-sm shadow-sm ${
              m.role === 'user' 
                ? 'bg-gold-primary text-[#011612] font-bold rounded-br-none' 
                : 'glass text-white rounded-bl-none border-white/10'
            }`}>
              {m.text}
            </div>
          </div>
        ))}

        {loading && (
          <div className="flex justify-start">
            <div className="glass px-5 py-3.5 rounded-[24px] rounded-tl-none border-white/10 flex gap-1.5 items-center">
              <div className="w-1.5 h-1.5 bg-gold-primary rounded-full animate-bounce"></div>
              <div className="w-1.5 h-1.5 bg-gold-primary rounded-full animate-bounce [animation-delay:0.2s]"></div>
              <div className="w-1.5 h-1.5 bg-gold-primary rounded-full animate-bounce [animation-delay:0.4s]"></div>
            </div>
          </div>
        )}
        <div ref={messagesEndRef} className="h-2" />
      </div>

      {/* حقل الإدخال الثابت في الأسفل */}
      <div className="flex gap-2 items-center bg-transparent pt-2">
        <button 
          onClick={startVoiceAssistant}
          className={`w-12 h-12 rounded-2xl flex items-center justify-center transition-all ${isListening ? 'bg-red-500 shadow-lg animate-pulse' : 'glass border-white/10 text-gold-primary'}`}
        >
          <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
            <path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z"/><path d="M19 10v2a7 7 0 0 1-14 0v-2"/><line x1="12" y1="19" x2="12" y2="23"/><line x1="8" y1="23" x2="16" y2="23"/>
          </svg>
        </button>
        <div className="relative flex-1">
          <input 
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && sendMessage()}
            placeholder={isAr ? "اكتب هنا..." : "Type here..."}
            className="w-full h-12 px-5 pr-12 glass rounded-2xl border-white/10 outline-none text-white text-sm focus:border-gold-primary/30"
          />
          <button 
            onClick={() => sendMessage()}
            disabled={!input.trim() || loading}
            className={`absolute right-1 top-1/2 -translate-y-1/2 w-10 h-10 rounded-xl flex items-center justify-center transition-all ${!input.trim() || loading ? 'opacity-20 text-white' : 'bg-gold-primary text-[#011612] shadow-md active:scale-95'}`}
          >
            <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3">
              <path d="M22 2L11 13M22 2l-7 20-4-9-9-4 20-7z" />
            </svg>
          </button>
        </div>
      </div>
    </div>
  );
};

export default AIChat;
