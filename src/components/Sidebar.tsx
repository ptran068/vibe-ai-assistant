import { useEffect, useState } from 'react';
import { useChatStore } from '../store/chatStore';
import { MessageSquare, Plus, Trash2, Settings, FolderOpen, Search } from 'lucide-react';
import { cn } from '../lib/utils';
import { formatDistanceToNow } from 'date-fns';
import { motion, AnimatePresence } from 'motion/react';
import { SettingsModal } from './SettingsModal';

export function Sidebar() {
  const { 
    conversations, 
    currentConversationId, 
    setCurrentConversationId, 
    fetchConversations, 
    createConversation, 
    deleteConversation,
    fetchMessages,
    userName
  } = useChatStore();

  useEffect(() => {
    fetchConversations();
  }, [fetchConversations]);

  const handleSelectConversation = (id: string) => {
    setCurrentConversationId(id);
    fetchMessages(id);
  };

  const handleNewChat = async () => {
    await createConversation('New Chat');
  };

  const [isSettingsOpen, setIsSettingsOpen] = useState(false);

  return (
    <div className="w-64 bg-zinc-50 border-r border-zinc-200 flex flex-col h-full shrink-0">
      <div className="p-4">
        <button 
          onClick={handleNewChat}
          className="w-full flex items-center gap-2 bg-white border border-zinc-200 hover:bg-zinc-100 text-zinc-800 px-4 py-2 rounded-xl shadow-sm transition-all font-medium text-sm"
        >
          <Plus size={16} />
          New Chat
        </button>
      </div>

      <div className="px-4 pb-2">
        <div className="relative">
          <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-zinc-400" />
          <input 
            type="text" 
            placeholder="Search chats..." 
            className="w-full bg-white border border-zinc-200 rounded-lg pl-9 pr-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-zinc-200 transition-all"
          />
        </div>
      </div>

      <div className="flex-1 overflow-y-auto px-2 py-2 space-y-1">
        {conversations.length === 0 ? (
          <div className="text-center text-zinc-400 text-sm mt-10">
            No conversations yet
          </div>
        ) : (
          <AnimatePresence>
            {conversations.map((conv) => (
              <motion.div 
                key={conv.id}
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                className={cn(
                  "group flex items-center justify-between px-3 py-2.5 rounded-lg cursor-pointer transition-colors",
                  currentConversationId === conv.id 
                    ? "bg-zinc-200/60 text-zinc-900" 
                    : "hover:bg-zinc-100 text-zinc-600"
                )}
                onClick={() => handleSelectConversation(conv.id)}
              >
                <div className="flex items-center gap-3 overflow-hidden">
                  <MessageSquare size={16} className={cn(
                    "shrink-0",
                    currentConversationId === conv.id ? "text-zinc-700" : "text-zinc-400"
                  )} />
                  <div className="flex flex-col overflow-hidden">
                    <span className="truncate text-sm font-medium">{conv.title}</span>
                    <span className="text-[10px] text-zinc-400">
                      {formatDistanceToNow(new Date(conv.updated_at), { addSuffix: true })}
                    </span>
                  </div>
                </div>
                <button 
                  onClick={(e) => {
                    e.stopPropagation();
                    deleteConversation(conv.id);
                  }}
                  className="opacity-0 group-hover:opacity-100 p-1 hover:bg-zinc-300 rounded text-zinc-500 hover:text-red-500 transition-all"
                >
                  <Trash2 size={14} />
                </button>
              </motion.div>
            ))}
          </AnimatePresence>
        )}
      </div>

      <div className="p-4 border-t border-zinc-200 space-y-2">
        <button 
          onClick={() => setIsSettingsOpen(true)}
          className="w-full flex items-center gap-3 px-3 py-2 text-sm text-zinc-600 hover:bg-zinc-100 rounded-lg transition-colors"
        >
          <Settings size={16} />
          Settings
        </button>
      </div>

      <SettingsModal 
        isOpen={isSettingsOpen} 
        onClose={() => setIsSettingsOpen(false)} 
      />
    </div>
  );
}
