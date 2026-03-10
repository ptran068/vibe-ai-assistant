import { useChatStore } from '../store/chatStore';
import { ChevronDown, User, Sparkles, Code, BookOpen } from 'lucide-react';
import { cn } from '../lib/utils';
import { useState } from 'react';

export function TopNav() {
  const { model, agent, setModel, setAgent, userName } = useChatStore();
  const [showModelDropdown, setShowModelDropdown] = useState(false);
  const [showAgentDropdown, setShowAgentDropdown] = useState(false);

  const models = [
    { id: 'gemini-3-flash-preview', name: 'Gemini 3 Flash' },
    { id: 'gemini-3.1-pro-preview', name: 'Gemini 3.1 Pro' },
  ];

  const agents = [
    { id: 'default', name: 'General Assistant', icon: Sparkles },
    { id: 'coding', name: 'Coding Expert', icon: Code },
    { id: 'research', name: 'Research Analyst', icon: BookOpen },
  ];

  const currentModel = models.find(m => m.id === model) || models[0];
  const currentAgent = agents.find(a => a.id === agent) || agents[0];
  const AgentIcon = currentAgent.icon;

  return (
    <div className="h-14 border-b border-zinc-200 bg-white/80 backdrop-blur-md flex items-center justify-between px-6 sticky top-0 z-10">
      <div className="flex items-center gap-4">
        {/* Model Selector */}
        <div className="relative">
          <button 
            onClick={() => {
              setShowModelDropdown(!showModelDropdown);
              setShowAgentDropdown(false);
            }}
            className="flex items-center gap-2 px-3 py-1.5 rounded-lg hover:bg-zinc-100 transition-colors text-sm font-medium text-zinc-700"
          >
            {currentModel.name}
            <ChevronDown size={14} className="text-zinc-400" />
          </button>
          
          {showModelDropdown && (
            <div className="absolute top-full left-0 mt-1 w-48 bg-white border border-zinc-200 rounded-xl shadow-lg py-1 z-50">
              {models.map(m => (
                <button
                  key={m.id}
                  onClick={() => {
                    setModel(m.id);
                    setShowModelDropdown(false);
                  }}
                  className={cn(
                    "w-full text-left px-4 py-2 text-sm hover:bg-zinc-50 transition-colors",
                    model === m.id ? "text-indigo-600 font-medium" : "text-zinc-700"
                  )}
                >
                  {m.name}
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="w-px h-4 bg-zinc-300"></div>

        {/* Agent Selector */}
        <div className="relative">
          <button 
            onClick={() => {
              setShowAgentDropdown(!showAgentDropdown);
              setShowModelDropdown(false);
            }}
            className="flex items-center gap-2 px-3 py-1.5 rounded-lg hover:bg-zinc-100 transition-colors text-sm font-medium text-zinc-700"
          >
            <AgentIcon size={14} className="text-indigo-500" />
            {currentAgent.name}
            <ChevronDown size={14} className="text-zinc-400" />
          </button>
          
          {showAgentDropdown && (
            <div className="absolute top-full left-0 mt-1 w-56 bg-white border border-zinc-200 rounded-xl shadow-lg py-1 z-50">
              {agents.map(a => {
                const Icon = a.icon;
                return (
                  <button
                    key={a.id}
                    onClick={() => {
                      setAgent(a.id);
                      setShowAgentDropdown(false);
                    }}
                    className={cn(
                      "w-full flex items-center gap-3 px-4 py-2 text-sm hover:bg-zinc-50 transition-colors",
                      agent === a.id ? "text-indigo-600 font-medium" : "text-zinc-700"
                    )}
                  >
                    <Icon size={14} className={agent === a.id ? "text-indigo-500" : "text-zinc-400"} />
                    {a.name}
                  </button>
                )
              })}
            </div>
          )}
        </div>
      </div>

      <div className="flex items-center gap-3">
        <button className="flex items-center gap-2 px-3 py-1.5 hover:bg-zinc-100 rounded-full transition-colors text-zinc-600 font-medium text-sm">
          <span>Hi {userName}</span>
          <div className="w-6 h-6 rounded-full bg-indigo-100 text-indigo-600 flex items-center justify-center text-xs">
            {userName.charAt(0).toUpperCase()}
          </div>
        </button>
      </div>
    </div>
  );
}
