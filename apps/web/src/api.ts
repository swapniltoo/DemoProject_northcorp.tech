import type {
  CreateCaseRequest,
  CaseResponse,
  CasesResponse,
  StartWorkflowRequest,
  WorkflowRunResponse
} from "./types.js";

const apiBaseUrl = import.meta.env.VITE_API_BASE_URL ?? "http://localhost:4000/api";

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`${apiBaseUrl}${path}`, {
    headers: {
      "Content-Type": "application/json",
      ...(init?.headers ?? {})
    },
    ...init
  });

  if (!response.ok) {
    const payload = await response.json().catch(() => ({ message: "Request failed." }));
    throw new Error(payload.message ?? "Request failed.");
  }

  return (await response.json()) as T;
}

export const api = {
  listCases: () => request<CasesResponse>("/cases"),
  createCase: (body: CreateCaseRequest) =>
    request<CaseResponse>("/cases", {
      method: "POST",
      body: JSON.stringify(body)
    }),
  startWorkflow: (body: StartWorkflowRequest) =>
    request<WorkflowRunResponse>("/workflow-runs", {
      method: "POST",
      body: JSON.stringify(body)
    })
};