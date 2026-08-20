import type { AgentId } from "@reviewer/shared";

export interface AgentReasoningProvider {
  summarize(agentId: AgentId, bullets: string[]): Promise<string>;
}

export class MockReasoningProvider implements AgentReasoningProvider {
  async summarize(agentId: AgentId, bullets: string[]): Promise<string> {
    const intro: Record<AgentId, string> = {
      "document-completeness": "Document review",
      "identity-consistency": "Identity review",
      "risk-indicator": "Risk review",
      recommendation: "Recommendation synthesis"
    };

    return `${intro[agentId]}: ${bullets.join(" ")}`;
  }
}