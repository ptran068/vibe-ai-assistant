import { MessageList } from './MessageList';
import { ChatInput } from './ChatInput';
import { TopNav } from './TopNav';

export function ChatArea() {
  return (
    <div className="flex-1 flex flex-col h-full bg-white relative">
      <TopNav />
      <MessageList />
      <ChatInput />
    </div>
  );
}
