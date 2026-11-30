import { MessageCircle } from "lucide-react";
import { getI18n } from "@/lib/i18n/server";

// Shown on desktop next to the conversation list; on phones the list takes the whole screen.
export default async function MessagesIndex() {
  const { t } = await getI18n();
  return (
    <div className="flex h-full flex-col items-center justify-center gap-3 px-6 text-center text-slate-500">
      <MessageCircle className="h-10 w-10" aria-hidden />
      <p>{t("chat.selectConversation")}</p>
    </div>
  );
}
