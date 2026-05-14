import { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { MessageSquare, X, Send, Sparkles, User, Bot, ArrowRight, Loader2 } from 'lucide-react';
import { Logo } from './Logo';
import { aiService } from '../../services/aiService';
import { Product, View } from '../../types';

interface Message {
  role: 'user' | 'model';
  text: string;
}

interface ScentAssistantProps {
  products: Product[];
  navigateTo: (view: View, product?: Product) => void;
}

export function ScentAssistant({ products, navigateTo }: ScentAssistantProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [input, setInput] = useState('');
  const [messages, setMessages] = useState<Message[]>([
    { role: 'model', text: "Welcome to the Mubaraka Maison De Parfum. I am your Scent Sommelier. Tell me about the mood you'd like to evoke, or an occasion you're preparing for." }
  ]);
  const [isLoading, setIsLoading] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleOpen = () => setIsOpen(true);
    window.addEventListener('open-scent-assistant', handleOpen);
    return () => window.removeEventListener('open-scent-assistant', handleOpen);
  }, []);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, isLoading]);

  const handleSend = async () => {
    if (!input.trim() || isLoading) return;

    const userMessage = input.trim();
    setInput('');
    setMessages(prev => [...prev, { role: 'user', text: userMessage }]);
    setIsLoading(true);

    try {
      const chatHistory = messages.map(m => ({
        role: m.role,
        parts: [{ text: m.text }]
      }));

      const response = await aiService.getScentRecommendations(userMessage, products, chatHistory);
      setMessages(prev => [...prev, { role: 'model', text: response || "I'm sorry, I couldn't process that. Could you rephrase it?" }]);
    } catch (error) {
      setMessages(prev => [...prev, { role: 'model', text: "The Sommelier is momentarily away. Please wait a moment." }]);
    } finally {
      setIsLoading(false);
    }
  };

  const renderTextWithLinks = (text: string) => {
    // Look for [Product: NAME] pattern and basic bolding *text*
    const parts = text.split(/(\[Product: .*?\]|\*.*?\*)/g);
    return parts.map((part, i) => {
      // Handle Product Links
      const productMatch = part.match(/\[Product: (.*?)\]/);
      if (productMatch) {
        const productName = productMatch[1];
        const product = products.find(p => p.name === productName);
        if (product) {
          return (
            <button
              key={i}
              onClick={() => {
                navigateTo('product', product);
                setIsOpen(false);
              }}
              className="inline-flex items-center gap-1 text-mahogany font-bold hover:underline cursor-pointer decoration-2 underline-offset-4"
            >
              {productName}
              <ArrowRight size={12} />
            </button>
          );
        }
        return productName;
      }

      // Handle Bolding *text*
      const boldMatch = part.match(/\*(.*?)\*/);
      if (boldMatch) {
        return <strong key={i} className="font-bold text-black">{boldMatch[1]}</strong>;
      }

      return part;
    });
  };

  return (
    <>
      {/* Floating Toggle Button */}
      <motion.button
        initial={{ scale: 0, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        whileHover={{ scale: 1.1 }}
        whileTap={{ scale: 0.9 }}
        onClick={() => setIsOpen(!isOpen)}
        className="fixed bottom-6 right-6 z-[90] w-14 h-14 bg-black text-white rounded-full flex items-center justify-center shadow-2xl hover:bg-mahogany transition-colors"
      >
        {isOpen ? <X size={24} /> : <MessageSquare size={24} />}
        {!isOpen && (
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            className="absolute right-full mr-4 bg-white px-4 py-2 rounded-xl shadow-lg border border-gray-100 whitespace-nowrap text-xs font-medium text-black pointer-events-none hidden md:block"
          >
            Ask Sommelier
          </motion.div>
        )}
      </motion.button>

      {/* Chat Window */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: 20, scale: 0.95, transformOrigin: 'bottom right' }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.95 }}
            className="fixed inset-0 md:inset-auto md:bottom-24 md:right-6 z-[90] w-full md:w-[400px] h-[100dvh] md:h-[600px] md:max-h-[70vh] bg-white border-none md:border md:border-gray-100 rounded-none md:rounded-3xl shadow-2xl flex flex-col overflow-hidden"
          >
            {/* Header */}
            <div className="p-6 bg-black text-white flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-white/10 flex items-center justify-center text-white border border-white/10">
                  <Logo className="w-6 h-6" />
                </div>
                <div>
                  <h3 className="text-sm font-serif italic text-white">Scent Sommelier</h3>
                  <div className="flex items-center gap-2">
                    <span className="w-1.5 h-1.5 rounded-full bg-green-500 animate-pulse" />
                    <span className="text-[10px] uppercase tracking-widest opacity-80 text-white/80">Online</span>
                  </div>
                </div>
              </div>
              <button 
                onClick={() => setIsOpen(false)}
                className="md:hidden p-2 hover:bg-white/10 rounded-full transition-colors"
              >
                <X size={20} />
              </button>
            </div>

            {/* Messages */}
            <div 
              ref={scrollRef}
              className="flex-1 overflow-y-auto p-6 space-y-6 scroll-smooth bg-gray-50/50"
            >
              {messages.map((m, i) => (
                <motion.div
                  key={i}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'} gap-3`}
                >
                  {m.role === 'model' && (
                    <div className="w-8 h-8 rounded-full bg-black flex-none flex items-center justify-center text-white">
                      <Bot size={14} />
                    </div>
                  )}
                  <div className={`max-w-[80%] p-4 rounded-2xl text-[13px] leading-relaxed whitespace-pre-wrap ${
                    m.role === 'user' 
                      ? 'bg-black text-white rounded-tr-none shadow-md' 
                      : 'bg-white border border-gray-100 text-gray-800 rounded-tl-none shadow-sm'
                  }`}>
                    {renderTextWithLinks(m.text)}
                  </div>
                  {m.role === 'user' && (
                    <div className="w-8 h-8 rounded-full bg-mahogany flex-none flex items-center justify-center text-white">
                      <User size={14} />
                    </div>
                  )}
                </motion.div>
              ))}
              {isLoading && (
                <div className="flex justify-start gap-3">
                  <div className="w-8 h-8 rounded-full bg-black flex-none flex items-center justify-center text-white">
                    <Loader2 size={14} className="animate-spin" />
                  </div>
                  <div className="bg-white border border-gray-100 p-4 rounded-2xl rounded-tl-none max-w-[80%] shadow-sm">
                    <div className="flex gap-1">
                      <motion.div animate={{ opacity: [0, 1, 0] }} transition={{ repeat: Infinity, duration: 1, delay: 0 }} className="w-1 h-1 rounded-full bg-gray-400" />
                      <motion.div animate={{ opacity: [0, 1, 0] }} transition={{ repeat: Infinity, duration: 1, delay: 0.2 }} className="w-1 h-1 rounded-full bg-gray-400" />
                      <motion.div animate={{ opacity: [0, 1, 0] }} transition={{ repeat: Infinity, duration: 1, delay: 0.4 }} className="w-1 h-1 rounded-full bg-gray-400" />
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Input */}
            <div className="p-4 bg-white border-t border-gray-100">
              <div className="relative flex items-center">
                <input
                  type="text"
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyPress={(e) => e.key === 'Enter' && handleSend()}
                  placeholder="Describe your perfect scent..."
                  className="w-full pl-6 pr-14 py-4 bg-gray-50 border-none rounded-2xl text-sm focus:ring-1 focus:ring-black placeholder:text-gray-400"
                />
                <button
                  disabled={isLoading || !input.trim()}
                  onClick={handleSend}
                  className="absolute right-2 p-3 bg-black text-white rounded-xl hover:bg-mahogany disabled:opacity-30 transition-all flex items-center justify-center"
                >
                  <Send size={18} />
                </button>
              </div>
              <p className="mt-3 text-[9px] text-center text-gray-400 uppercase tracking-widest">
                Curated by Mubaraka Intelligence
              </p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
