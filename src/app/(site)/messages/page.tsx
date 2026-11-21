import { MessageCircle } from "lucide-react";

// Shown on desktop next to the conversation list; on phones the list takes the whole screen.
export default function MessagesIndex() {
  return (
    <div className="flex h-full flex-col items-center justify-center gap-3 px-6 text-center text-slate-500">
      <MessageCircle className="h-10 w-10" aria-hidden />
      <p>Select a conversation to read it.</p>
    </div>
  );
}
