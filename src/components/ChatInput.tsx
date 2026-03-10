import { useState, useRef, useEffect } from 'react';
import { useChatStore } from '../store/chatStore';
import { Send, Paperclip, Mic, Camera, X, FileText } from 'lucide-react';
import { cn } from '../lib/utils';
import { motion, AnimatePresence } from 'motion/react';

export function ChatInput() {
  const [input, setInput] = useState('');
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const { sendMessage, isGenerating } = useChatStore();
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const [isCameraOpen, setIsCameraOpen] = useState(false);
  const [stream, setStream] = useState<MediaStream | null>(null);

  const [isListening, setIsListening] = useState(false);
  const [interimTranscript, setInterimTranscript] = useState('');
  const recognitionRef = useRef<any>(null);

  useEffect(() => {
    if (typeof window !== 'undefined' && ('SpeechRecognition' in window || 'webkitSpeechRecognition' in window)) {
      const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
      recognitionRef.current = new SpeechRecognition();
      recognitionRef.current.continuous = true;
      recognitionRef.current.interimResults = true;

      recognitionRef.current.onresult = (event: any) => {
        let currentInterim = '';
        for (let i = event.resultIndex; i < event.results.length; i++) {
          const transcript = event.results[i][0].transcript;
          if (event.results[i].isFinal) {
            setInput((prev) => prev + transcript + ' ');
          } else {
            currentInterim += transcript;
          }
        }
        setInterimTranscript(currentInterim);
      };

      recognitionRef.current.onerror = (event: any) => {
        console.error('Speech recognition error', event.error);
        setIsListening(false);
        setInterimTranscript('');
      };

      recognitionRef.current.onend = () => {
        setIsListening(false);
        setInterimTranscript('');
      };
    }
  }, []);

  const toggleListening = () => {
    if (isListening) {
      recognitionRef.current?.stop();
      setIsListening(false);
    } else {
      try {
        recognitionRef.current?.start();
        setIsListening(true);
      } catch (e) {
        console.error("Could not start speech recognition:", e);
      }
    }
  };

  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
      textareaRef.current.style.height = `${Math.min(textareaRef.current.scrollHeight, 200)}px`;
    }
  }, [input]);

  const handleSubmit = (e?: React.FormEvent) => {
    e?.preventDefault();
    if ((!input.trim() && !imagePreview) || isGenerating) return;
    
    sendMessage(input.trim(), imagePreview || undefined);
    setInput('');
    setImagePreview(null);
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSubmit();
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setImagePreview(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const openCamera = async () => {
    try {
      const mediaStream = await navigator.mediaDevices.getUserMedia({ video: true });
      setStream(mediaStream);
      setIsCameraOpen(true);
      if (videoRef.current) {
        videoRef.current.srcObject = mediaStream;
      }
    } catch (err) {
      console.error("Error accessing camera:", err);
      alert("Could not access camera. Please ensure you have granted permission.");
    }
  };

  const closeCamera = () => {
    if (stream) {
      stream.getTracks().forEach(track => track.stop());
      setStream(null);
    }
    setIsCameraOpen(false);
  };

  const captureImage = () => {
    if (videoRef.current) {
      const canvas = document.createElement('canvas');
      canvas.width = videoRef.current.videoWidth;
      canvas.height = videoRef.current.videoHeight;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.drawImage(videoRef.current, 0, 0, canvas.width, canvas.height);
        setImagePreview(canvas.toDataURL('image/jpeg'));
        closeCamera();
      }
    }
  };

  const handlePaste = (e: React.ClipboardEvent<HTMLTextAreaElement>) => {
    const items = e.clipboardData?.items;
    if (!items) return;

    for (let i = 0; i < items.length; i++) {
      const type = items[i].type;
      if (
        type.indexOf('image') !== -1 || 
        type === 'application/pdf' ||
        type === 'text/csv' ||
        type === 'application/json' ||
        type === 'application/msword' ||
        type === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' ||
        type === 'text/plain'
      ) {
        const file = items[i].getAsFile();
        if (file) {
          const reader = new FileReader();
          reader.onloadend = () => {
            setImagePreview(reader.result as string);
          };
          reader.readAsDataURL(file);
        }
      }
    }
  };

  return (
    <div className="p-4 bg-white border-t border-zinc-200 relative">
      <AnimatePresence>
        {isCameraOpen && (
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 20 }}
            className="absolute bottom-full left-0 right-0 p-4 bg-zinc-900 rounded-t-2xl z-50 flex flex-col items-center shadow-2xl"
          >
            <div className="relative w-full max-w-md aspect-video bg-black rounded-xl overflow-hidden mb-4">
              <video 
                ref={videoRef} 
                autoPlay 
                playsInline 
                className="w-full h-full object-cover"
              />
              <button 
                onClick={closeCamera}
                className="absolute top-2 right-2 p-1.5 bg-black/50 text-white rounded-full hover:bg-black/70 transition-colors"
              >
                <X size={16} />
              </button>
            </div>
            <button 
              onClick={captureImage}
              className="w-16 h-16 rounded-full border-4 border-zinc-300 bg-white hover:bg-zinc-200 transition-colors flex items-center justify-center"
            >
              <div className="w-12 h-12 rounded-full bg-white border border-zinc-200" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="max-w-4xl mx-auto relative">
        <AnimatePresence>
          {imagePreview && (
            <motion.div 
              initial={{ opacity: 0, scale: 0.9, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 10 }}
              className="absolute bottom-full left-4 mb-2"
            >
              <div className="relative group">
                {!imagePreview.startsWith('data:image/') ? (
                  <div className="flex items-center justify-center h-24 w-24 bg-zinc-100 rounded-xl border-2 border-white shadow-md">
                    <FileText size={32} className="text-zinc-500" />
                  </div>
                ) : (
                  <img 
                    src={imagePreview} 
                    alt="Preview" 
                    className="h-24 w-24 object-cover rounded-xl border-2 border-white shadow-md"
                  />
                )}
                <button
                  onClick={() => setImagePreview(null)}
                  className="absolute -top-2 -right-2 p-1 bg-zinc-900 text-white rounded-full opacity-0 group-hover:opacity-100 transition-opacity shadow-sm hover:bg-zinc-800"
                >
                  <X size={14} />
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        <form 
          onSubmit={handleSubmit}
          className={cn(
            "relative flex items-end gap-2 bg-white border rounded-2xl p-2 transition-all shadow-sm",
            isGenerating ? "border-zinc-200 bg-zinc-50" : "border-zinc-300 focus-within:border-indigo-500 focus-within:ring-1 focus-within:ring-indigo-500"
          )}
        >
          <input 
            type="file" 
            accept="image/*,application/pdf,text/csv,application/json,.doc,.docx,text/plain" 
            className="hidden" 
            ref={fileInputRef}
            onChange={handleFileChange}
          />
          <div className="flex items-center gap-1 shrink-0">
            <button 
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="p-2.5 text-zinc-400 hover:text-zinc-600 hover:bg-zinc-100 rounded-xl transition-colors"
              title="Upload file"
            >
              <Paperclip size={20} />
            </button>
            <button 
              type="button"
              onClick={openCamera}
              className="p-2.5 text-zinc-400 hover:text-zinc-600 hover:bg-zinc-100 rounded-xl transition-colors hidden sm:block"
              title="Take photo"
            >
              <Camera size={20} />
            </button>
          </div>
          
          <div className="w-full flex-1 flex flex-col">
            <textarea
              ref={textareaRef}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              onPaste={handlePaste}
              placeholder="Message AI Assistant..."
              className="w-full max-h-[200px] py-2.5 px-2 bg-transparent border-none focus:outline-none resize-none text-[15px] text-zinc-800 placeholder:text-zinc-400"
              rows={1}
              disabled={isGenerating}
            />
            {interimTranscript && (
              <div className="px-2 pb-1 text-[14px] text-indigo-500 italic animate-pulse">
                {interimTranscript}
              </div>
            )}
          </div>

          <div className="flex items-center gap-1 shrink-0">
            {input.length === 0 && !imagePreview ? (
              <motion.button 
                initial={{ scale: 0.8, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                type="button"
                onClick={toggleListening}
                className={cn(
                  "p-2.5 rounded-xl transition-colors",
                  isListening ? "text-red-500 bg-red-50 hover:bg-red-100" : "text-zinc-400 hover:text-zinc-600 hover:bg-zinc-100"
                )}
              >
                <Mic size={20} className={cn(isListening && "animate-pulse")} />
              </motion.button>
            ) : (
              <motion.button 
                initial={{ scale: 0.8, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                type="submit"
                disabled={isGenerating || (!input.trim() && !imagePreview)}
                className={cn(
                  "p-2.5 rounded-xl transition-all flex items-center justify-center",
                  (input.trim() || imagePreview) && !isGenerating
                    ? "bg-indigo-600 text-white hover:bg-indigo-700 shadow-sm" 
                    : "bg-zinc-100 text-zinc-400"
                )}
              >
                <Send size={18} className={cn((input.trim() || imagePreview) && !isGenerating && "ml-0.5")} />
              </motion.button>
            )}
          </div>
        </form>
        <div className="text-center mt-2">
          <span className="text-[11px] text-zinc-400">
            AI Assistant can make mistakes. Consider verifying important information.
          </span>
        </div>
      </div>
    </div>
  );
}
