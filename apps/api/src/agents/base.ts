import { ZodError, type ZodType } from "zod";
import type { AgentId, OnboardingCase } from "@reviewer/shared";

import type { AgentReasoningProvider } from "../ai/provider.js";

export class RetryableAgentError extends Error {
  readonly retryable = true;
}

export interface AgentExecutionContext {
  caseData: OnboardingCase;
  provider: AgentReasoningProvider;
  attempt: number;
}

export abstract class WorkflowAgent<TInput, TOutput> {
  constructor(
    readonly id: AgentId,
    readonly goal: string,
    readonly inputSchema: ZodType,
    readonly outputSchema: ZodType<TOutput>,
    readonly maxAttempts = 2
  ) {}

  async execute(rawInput: unknown, context: AgentExecutionContext): Promise<TOutput> {
    const input = this.inputSchema.parse(rawInput) as TInput;

    if (
      context.caseData.simulation?.transientFailures?.includes(this.id) &&
      context.attempt === 1
    ) {
      throw new RetryableAgentError(`${this.id} hit a synthetic transient failure.`);
    }

    const result = await this.run(input, context);

    try {
      const adjustedResult =
        context.caseData.simulation?.incompleteOutputs?.includes(this.id) &&
        typeof result === "object" &&
        result !== null
          ? { ...(result as Record<string, unknown>), summary: undefined }
          : result;

      return this.outputSchema.parse(adjustedResult);
    } catch (error) {
      if (error instanceof ZodError) {
        throw new RetryableAgentError(
          `${this.id} returned invalid structured output: ${error.issues
            .map((issue) => issue.path.join(".") || issue.message)
            .join(", ")}`
        );
      }

      throw error;
    }
  }

  protected abstract run(
    input: TInput,
    context: AgentExecutionContext
  ): Promise<unknown>;
}