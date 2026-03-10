import { create } from 'zustand';
import { GoogleGenAI } from '@google/genai';
import * as mammoth from 'mammoth';

const processAttachment = async (base64Data: string, mimeType: string) => {
  if (mimeType === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document') {
    try {
      const binaryString = atob(base64Data);
      const len = binaryString.length;
      const bytes = new Uint8Array(len);
      for (let i = 0; i < len; i++) {
        bytes[i] = binaryString.charCodeAt(i);
      }
      const result = await mammoth.extractRawText({ arrayBuffer: bytes.buffer });
      return { text: `[Document Content]:\n${result.value}` };
    } catch (e) {
      console.error('Failed to parse docx', e);
      return { text: '[Failed to read document content]' };
    }
  } else if (mimeType === 'application/json' || mimeType === 'text/csv' || mimeType === 'text/plain') {
    try {
      const text = new TextDecoder().decode(Uint8Array.from(atob(base64Data), c => c.charCodeAt(0)));
      return { text: `[Document Content]:\n${text}` };
    } catch (e) {
      console.error('Failed to parse text document', e);
      return { inlineData: { mimeType: 'text/plain', data: base64Data } };
    }
  } else {
    return { inlineData: { mimeType, data: base64Data } };
  }
};

export interface Message {
  id: string;
  role: 'user' | 'model';
  content: string;
  image_data?: string;
  created_at?: string;
}

export interface Conversation {
  id: string;
  title: string;
  created_at: string;
  updated_at: string;
}

interface ChatState {
  conversations: Conversation[];
  currentConversationId: string | null;
  messages: Message[];
  isGenerating: boolean;
  model: string;
  agent: string;
  userName: string;
  
  setConversations: (conversations: Conversation[]) => void;
  setCurrentConversationId: (id: string | null) => void;
  setMessages: (messages: Message[]) => void;
  addMessage: (message: Message) => void;
  updateLastMessage: (content: string) => void;
  setIsGenerating: (isGenerating: boolean) => void;
  setModel: (model: string) => void;
  setAgent: (agent: string) => void;
  setUserName: (name: string) => void;
  
  fetchConversations: () => Promise<void>;
  createConversation: (title?: string) => Promise<string>;
  deleteConversation: (id: string) => Promise<void>;
  fetchMessages: (conversationId: string) => Promise<void>;
  sendMessage: (content: string, image_data?: string) => Promise<void>;
}

export const useChatStore = create<ChatState>((set, get) => ({
  conversations: [],
  currentConversationId: null,
  messages: [],
  isGenerating: false,
  model: 'gemini-3-flash-preview',
  agent: 'default',
  userName: localStorage.getItem('userName') || 'User',

  setConversations: (conversations) => set({ conversations }),
  setCurrentConversationId: (id) => set({ currentConversationId: id }),
  setMessages: (messages) => set({ messages }),
  addMessage: (message) => set((state) => ({ messages: [...state.messages, message] })),
  updateLastMessage: (content) => set((state) => {
    const newMessages = [...state.messages];
    if (newMessages.length > 0) {
      const lastMsg = newMessages[newMessages.length - 1];
      if (lastMsg.role === 'model') {
        lastMsg.content += content;
      }
    }
    return { messages: newMessages };
  }),
  setIsGenerating: (isGenerating) => set({ isGenerating }),
  setModel: (model) => set({ model }),
  setAgent: (agent) => set({ agent }),
  setUserName: (name) => {
    localStorage.setItem('userName', name);
    set({ userName: name });
  },

  fetchConversations: async () => {
    try {
      const res = await fetch('/api/conversations');
      if (!res.ok) {
        throw new Error(`HTTP error! status: ${res.status}`);
      }
      const text = await res.text();
      if (!text) return;
      try {
        const data = JSON.parse(text);
        set({ conversations: data });
      } catch (e) {
        console.error('Failed to parse conversations JSON:', text.substring(0, 100));
      }
    } catch (e) {
      console.error('Failed to fetch conversations', e);
    }
  },

  createConversation: async (title) => {
    try {
      const res = await fetch('/api/conversations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title: title || 'New Chat' })
      });
      if (!res.ok) {
        throw new Error(`HTTP error! status: ${res.status}`);
      }
      const text = await res.text();
      if (!text) return '';
      try {
        const data = JSON.parse(text);
        set((state) => ({ 
          conversations: [data, ...state.conversations],
          currentConversationId: data.id,
          messages: []
        }));
        return data.id;
      } catch (e) {
        console.error('Failed to parse create conversation JSON:', text.substring(0, 100));
        return '';
      }
    } catch (e) {
      console.error('Failed to create conversation', e);
      return '';
    }
  },

  deleteConversation: async (id) => {
    try {
      await fetch(`/api/conversations/${id}`, { method: 'DELETE' });
      set((state) => ({
        conversations: state.conversations.filter(c => c.id !== id),
        currentConversationId: state.currentConversationId === id ? null : state.currentConversationId,
        messages: state.currentConversationId === id ? [] : state.messages
      }));
    } catch (e) {
      console.error('Failed to delete conversation', e);
    }
  },

  fetchMessages: async (conversationId) => {
    try {
      const res = await fetch(`/api/conversations/${conversationId}/messages`);
      if (!res.ok) {
        throw new Error(`HTTP error! status: ${res.status}`);
      }
      const text = await res.text();
      if (!text) return;
      try {
        const data = JSON.parse(text);
        set({ messages: data, currentConversationId: conversationId });
      } catch (e) {
        console.error('Failed to parse messages JSON:', text.substring(0, 100));
      }
    } catch (e) {
      console.error('Failed to fetch messages', e);
    }
  },

  sendMessage: async (content, image_data) => {
    let { currentConversationId, model, agent } = get();
    
    if (!currentConversationId) {
      currentConversationId = await get().createConversation(content.substring(0, 30) + '...');
    }

    if (!currentConversationId) return;

    const userMessage: Message = {
      id: Date.now().toString(),
      role: 'user',
      content,
      image_data
    };

    set((state) => ({
      messages: [...state.messages, userMessage],
      isGenerating: true
    }));

    // Add a placeholder for AI response
    const aiMessage: Message = {
      id: (Date.now() + 1).toString(),
      role: 'model',
      content: ''
    };
    set((state) => ({ messages: [...state.messages, aiMessage] }));

    let systemInstruction = "You are a helpful AI assistant.";
    if (agent === 'coding') {
      systemInstruction = "You are an expert software engineer. Provide clean, efficient, and well-documented code.";
    } else if (agent === 'research') {
      systemInstruction = "You are an expert researcher. Provide detailed, factual, and well-structured information.";
    }

    try {
      // Save user message to DB
      await fetch(`/api/conversations/${currentConversationId}/messages`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ role: 'user', content, image_data })
      });

      // Get history for context
      const history = get().messages.slice(0, -2); // Exclude the new user message and placeholder
      let contents: any[] = [];
      
      for (const msg of history) {
        const parts: any[] = [];
        if (msg.image_data) {
          const mimeTypeMatch = msg.image_data.match(/^data:(.*?);base64,/);
          const mimeType = mimeTypeMatch ? mimeTypeMatch[1] : 'image/jpeg';
          const base64Data = msg.image_data.replace(/^data:.*?;base64,/, '');
          
          const processedPart = await processAttachment(base64Data, mimeType);
          parts.push(processedPart);
        }
        if (msg.content) {
          parts.push({ text: msg.content });
        }
        contents.push({
          role: msg.role === 'user' ? 'user' : 'model',
          parts
        });
      }

      const currentUserParts: any[] = [];
      if (image_data) {
        const mimeTypeMatch = image_data.match(/^data:(.*?);base64,/);
        const mimeType = mimeTypeMatch ? mimeTypeMatch[1] : 'image/jpeg';
        const base64Data = image_data.replace(/^data:.*?;base64,/, '');
        
        const processedPart = await processAttachment(base64Data, mimeType);
        currentUserParts.push(processedPart);
      }
      if (content) {
        currentUserParts.push({ text: content });
      }

      if (contents.length === 0) {
        contents = [{ role: 'user', parts: currentUserParts }];
      } else {
        contents.push({ role: 'user', parts: currentUserParts });
      }

      // @ts-ignore
      const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
      const responseStream = await ai.models.generateContentStream({
        model: model,
        contents: contents,
        config: {
          systemInstruction: systemInstruction
        }
      });

      let fullResponse = '';
      for await (const chunk of responseStream) {
        if (chunk.text) {
          fullResponse += chunk.text;
          get().updateLastMessage(chunk.text);
        }
      }

      // Save AI message to DB
      await fetch(`/api/conversations/${currentConversationId}/messages`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ role: 'model', content: fullResponse })
      });

    } catch (e: any) {
      console.error('Failed to send message', e);
      get().updateLastMessage('\\n\\n**Error:** ' + (e.message || 'Failed to connect to server.'));
    } finally {
      set({ isGenerating: false });
      // Refresh conversations to update timestamps
      get().fetchConversations();
    }
  }
}));
