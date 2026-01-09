
import React, { useState, useRef, useEffect } from 'react';
import { GoogleGenAI, GenerateContentResponse } from "@google/genai";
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
  const [isTyping, setIsTyping] = useState(false);
  const [isListening, setIsListening] = useState(false);
  
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const isAr = lang === 'ar';

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isTyping]);

  const sendMessage = async (textOverride?: string) => {
    const textToSend = (textOverride || input).trim();
    if (!textToSend || isTyping) return;
    
    setMessages(prev => [...prev, { role: 'user', text: textToSend }]);
    setInput('');
    setIsTyping(true);

    try {
      const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
      const chat = ai.chats.create({
        model: 'gemini-3-flash-preview',
        config: {
          systemInstruction: `أنت "نبض AI"، مساعد إسلامي ذكي رفيق للمستخدم. 
          اجعل ردودك قصيرة، ملهمة، ودقيقة شرعياً. 
          اللغة: ${isAr ? 'العربية' : 'English'}.`,
        },
      });

      const responseStream = await chat.sendMessageStream({ message: textToSend });
      let fullResponse = '';
      
      // إضافة رسالة فارغة للذكاء الاصطناعي ليتم تحديثها
      setMessages(prev => [...prev, { role: 'ai', text: '' }]);

      for await (const chunk of responseStream) {
        const chunkText = (chunk as GenerateContentResponse).text || '';
        fullResponse += chunkText;
        setMessages(prev => {
          const newMessages = [...prev];
          newMessages[newMessages.length - 1].text = fullResponse;
          return newMessages;
        });
      }
    } catch (err) {
      console.error("Gemini Error:", err);
      setMessages(prev => [...prev, { role: 'ai', text: isAr ? "عذراً، حدث خطأ." : "Sorry, an error occurred." }]);
    } finally {
      setIsTyping(false);
    }
  };

  const startVoice = () => {
    const Recognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!Recognition) return;
    const rec = new Recognition();
    rec.lang = isAr ? 'ar-SA' : 'en-US';
    rec.onstart = () => setIsListening(true);
    rec.onend = () => setIsListening(false);
    rec.onresult = (e: any) => {
      const t = e.results[0][0].transcript;
      setInput(t);
      sendMessage(t);
    };
    rec.start();
  };

  return (
    <div className="flex flex-col h-[65vh] page-transition">
      <div className="text-center pb-4 mb-4 border-b border-white/5">
        <h2 className="text-xl font-bold text-white flex items-center justify-center gap-2">
          <SparklesIcon className="w-5 h-5 text-gold-primary" />
          {isAr ? 'مساعد نبض' : 'Nabd Assistant'}
        </h2>
      </div>

      <div className="flex-1 overflow-y-auto space-y-4 px-1 scrollbar-hide pb-4">
        {messages.length === 0 && (
          <div className="h-full flex flex-col items-center justify-center text-center opacity-30 py-10">
            <SparklesIcon className="w-12 h-12 text-gold-primary mb-4 animate-pulse" />
            <p className="text-xs font-bold leading-loose">
              {isAr ? 'أهلاً بك في نبض الذكي\nكيف يمكنني مساعدتك اليوم؟' : 'Welcome to Nabd AI\nHow can I help you today?'}
            </p>
          </div>
        )}

        {messages.map((m, i) => (
          <div key={i} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'} animate-in slide-in-from-bottom-2`}>
            <div className={`max-w-[85%] px-5 py-3 rounded-2xl text-sm leading-relaxed ${
              m.role === 'user' ? 'bg-gold-primary text-[#011612] font-bold rounded-br-none' : 'glass border-white/10 text-white rounded-bl-none'
            }`}>
              {m.text || (m.role === 'ai' && <div className="flex gap-1 py-1"><div className="w-1 h-1 bg-gold-primary rounded-full animate-bounce"></div><div className="w-1 h-1 bg-gold-primary rounded-full animate-bounce [animation-delay:0.2s]"></div><div className="w-1 h-1 bg-gold-primary rounded-full animate-bounce [animation-delay:0.4s]"></div></div>)}
            </div>
          </div>
        ))}
        <div ref={messagesEndRef} />
      </div>

      <div className="flex gap-2 pt-4 items-center">
        <button onClick={startVoice} className={`w-12 h-12 rounded-2xl flex items-center justify-center transition-all ${isListening ? 'bg-red-500 animate-pulse' : 'glass border-white/10 text-gold-primary'}`}>
          <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2.5"><path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z"/><path d="M19 10v2a7 7 0 0 1-14 0v-2"/><line x1="12" y1="19" x2="12" y2="23"/><line x1="8" y1="23" x2="16" y2="23"/></svg>
        </button>
        <div className="relative flex-1">
          <input 
            type="text" value={input} 
            onChange={e => setInput(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && sendMessage()}
            placeholder={isAr ? "اسأل نبض..." : "Ask Nabd..."}
            className="w-full h-12 px-5 pr-12 glass rounded-2xl border-white/10 outline-none text-white text-sm focus:border-gold-primary/40"
          />
          <button 
            onClick={() => sendMessage()} disabled={!input.trim() || isTyping}
            className={`absolute right-1 top-1/2 -translate-y-1/2 w-10 h-10 rounded-xl flex items-center justify-center transition-all ${!input.trim() ? 'opacity-20' : 'bg-gold-primary text-[#011612] shadow-lg active:scale-95'}`}
          >
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="3"><path d="M22 2L11 13M22 2l-7 20-4-9-9-4 20-7z" /></svg>
          </button>
        </div>
      </div>
    </div>
  );
};

export default AIChat;
