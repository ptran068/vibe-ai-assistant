import { Message as MessageType, useChatStore } from '../store/chatStore';
import { cn } from '../lib/utils';
import { Copy, Check, FileText } from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { Prism as SyntaxHighlighter } from 'react-syntax-highlighter';
import { vscDarkPlus } from 'react-syntax-highlighter/dist/esm/styles/prism';
import { useState } from 'react';
import { motion } from 'motion/react';

export function Message({ message }: { message: MessageType }) {
  const { userName } = useChatStore();
  const isUser = message.role === 'user';
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    navigator.clipboard.writeText(message.content);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <motion.div 
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className={cn(
        "flex gap-4 p-6 rounded-2xl max-w-4xl mx-auto w-full group",
        isUser ? "justify-end" : "justify-start"
      )}
    >
      <div className={cn(
        "min-w-0 space-y-2 max-w-[85%]",
        isUser ? "bg-zinc-100 text-zinc-800 rounded-2xl rounded-tr-sm px-5 py-3" : "bg-zinc-50/50 border border-zinc-100 rounded-2xl rounded-tl-sm px-5 py-4"
      )}>
        <div className="flex items-center justify-between">
          {!isUser && message.content && (
            <button 
              onClick={handleCopy}
              className="opacity-0 group-hover:opacity-100 p-1.5 text-zinc-400 hover:text-zinc-600 hover:bg-zinc-200 rounded-md transition-all ml-auto"
              title="Copy message"
            >
              {copied ? <Check size={14} className="text-emerald-500" /> : <Copy size={14} />}
            </button>
          )}
        </div>

        <div className={cn(
          "prose max-w-none text-[15px] leading-relaxed",
          isUser ? "prose-zinc text-zinc-800" : "prose-zinc"
        )}>
          {message.image_data && (
            <div className="mb-3">
              {!message.image_data.startsWith('data:image/') ? (
                <div className="flex items-center gap-3 p-3 bg-zinc-100 rounded-xl border border-zinc-200 w-fit">
                  <div className="p-2 bg-white rounded-lg shadow-sm">
                    <FileText size={24} className={
                      message.image_data.startsWith('data:application/pdf') ? "text-red-500" :
                      message.image_data.startsWith('data:text/csv') ? "text-green-500" :
                      message.image_data.startsWith('data:application/json') ? "text-yellow-500" :
                      message.image_data.startsWith('data:application/msword') || message.image_data.startsWith('data:application/vnd.openxmlformats-officedocument.wordprocessingml.document') ? "text-blue-500" :
                      message.image_data.startsWith('data:text/plain') ? "text-gray-500" :
                      "text-zinc-500"
                    } />
                  </div>
                  <div className="flex flex-col">
                    <span className="text-sm font-medium text-zinc-800">
                      {message.image_data.startsWith('data:application/pdf') ? "PDF Document" :
                       message.image_data.startsWith('data:text/csv') ? "CSV Document" :
                       message.image_data.startsWith('data:application/json') ? "JSON Document" :
                       message.image_data.startsWith('data:application/msword') || message.image_data.startsWith('data:application/vnd.openxmlformats-officedocument.wordprocessingml.document') ? "Word Document" :
                       message.image_data.startsWith('data:text/plain') ? "Text Document" :
                       "Document"}
                    </span>
                    <span className="text-xs text-zinc-500">Attached file</span>
                  </div>
                </div>
              ) : (
                <img 
                  src={message.image_data} 
                  alt="Attached image" 
                  className="max-w-full max-h-[300px] rounded-xl object-contain bg-black/5"
                />
              )}
            </div>
          )}
          {!isUser && message.content === '' ? (
            <div className="flex items-center gap-1.5 h-6">
              <div className="w-2 h-2 bg-zinc-400 rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
              <div className="w-2 h-2 bg-zinc-400 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
              <div className="w-2 h-2 bg-zinc-400 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
            </div>
          ) : (
            <ReactMarkdown
              remarkPlugins={[remarkGfm]}
              components={{
              code({ node, inline, className, children, ...props }: any) {
                const match = /language-(\w+)/.exec(className || '');
                return !inline && match ? (
                  <div className="relative rounded-xl overflow-hidden my-4 border border-zinc-800">
                    <div className="flex items-center justify-between px-4 py-2 bg-zinc-900 text-zinc-400 text-xs font-mono border-b border-zinc-800">
                      <span>{match[1]}</span>
                    </div>
                    <SyntaxHighlighter
                      style={vscDarkPlus as any}
                      language={match[1]}
                      PreTag="div"
                      customStyle={{ margin: 0, borderRadius: 0, background: '#09090b', padding: '1rem' }}
                      {...props}
                    >
                      {String(children).replace(/\\n$/, '')}
                    </SyntaxHighlighter>
                  </div>
                ) : (
                  <code className="bg-zinc-100 text-pink-600 px-1.5 py-0.5 rounded-md text-sm font-mono" {...props}>
                    {children}
                  </code>
                );
              },
              p: ({ children }) => <p className="mb-4 last:mb-0">{children}</p>,
              ul: ({ children }) => <ul className="list-disc pl-6 mb-4 space-y-2">{children}</ul>,
              ol: ({ children }) => <ol className="list-decimal pl-6 mb-4 space-y-2">{children}</ol>,
              li: ({ children }) => <li className="text-zinc-700">{children}</li>,
              a: ({ children, href }) => <a href={href} className="hover:underline text-indigo-600" target="_blank" rel="noreferrer">{children}</a>,
              blockquote: ({ children }) => <blockquote className="border-l-4 pl-4 italic my-4 border-zinc-300 text-zinc-600">{children}</blockquote>,
              table: ({ children }) => <div className="overflow-x-auto my-6"><table className="min-w-full divide-y rounded-lg border divide-zinc-200 border-zinc-200">{children}</table></div>,
              th: ({ children }) => <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider bg-zinc-50 text-zinc-500">{children}</th>,
              td: ({ children }) => <td className="px-4 py-3 whitespace-nowrap text-sm border-t text-zinc-700 border-zinc-200">{children}</td>,
            }}
          >
            {message.content}
          </ReactMarkdown>
          )}
        </div>
      </div>
    </motion.div>
  );
}
