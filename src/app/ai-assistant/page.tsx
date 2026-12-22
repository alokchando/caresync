import type { Metadata } from "next";

import { AiAssistantChat } from "@/components/ai/ai-assistant-chat";
import { AuthGuard } from "@/components/auth/auth-guard";

export const metadata: Metadata = {
  title: "AI Health Assistant",
  description:
    "Describe your symptoms to get general triage guidance, a recommended CareSync department, and matching specialists you can book.",
};

export default function AiAssistantPage() {
  return (
    <AuthGuard>
      <AiAssistantChat />
    </AuthGuard>
  );
}
