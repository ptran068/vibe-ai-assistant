import { useEffect, useRef } from 'react';
import { useChatStore } from '../store/chatStore';
import { Message } from './Message';
import { Sparkles } from 'lucide-react';
import { motion } from 'motion/react';

export function MessageList() {
  const { messages, isGenerating, sendMessage } = useChatStore();
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (bottomRef.current) {
      bottomRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, isGenerating]);

  if (messages.length === 0) {
    return (
      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex-1 flex flex-col items-center justify-center text-center p-8"
      >
        <div className="w-16 h-16 bg-indigo-50 text-indigo-500 rounded-2xl flex items-center justify-center mb-6 shadow-sm">
          <Sparkles size={32} />
        </div>
        <h2 className="text-2xl font-semibold text-zinc-900 mb-2">How can I help you today?</h2>
        <p className="text-zinc-500 max-w-md">
          I'm an advanced AI assistant. You can ask me to write code, analyze data, or help with your research.
        </p>
        
        <div className="grid grid-cols-2 gap-4 mt-12 w-full max-w-2xl">
          {[
            "Write a Python script to scrape a website",
            "Explain quantum computing simply",
            "Plan a 3-day trip to Tokyo",
            "Summarize the latest AI news"
          ].map((suggestion, i) => (
            <motion.button 
              key={i}
              onClick={() => sendMessage(suggestion)}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.1 }}
              className="p-4 text-left border border-zinc-200 rounded-xl hover:bg-zinc-50 hover:border-indigo-200 transition-all text-sm text-zinc-600 group"
            >
              <span className="block text-zinc-900 font-medium mb-1 group-hover:text-indigo-600 transition-colors">
                {suggestion.split(' ')[0]} {suggestion.split(' ')[1]}
              </span>
              {suggestion.split(' ').slice(2).join(' ')}
            </motion.button>
          ))}
        </div>
      </motion.div>
    );
  }

  return (
    <div className="flex-1 overflow-y-auto px-4 py-8 space-y-6 scroll-smooth">
      {messages.map((msg, i) => (
        <Message key={msg.id || i} message={msg} />
      ))}
      <div ref={bottomRef} className="h-4" />
    </div>
  );
}
