
import "dotenv/config";

import fs from "node:fs/promises";
import path from "node:path";
import { performance } from "node:perf_hooks";

import {
  evaluateAssertions,
  type AssertionResult,
  type ExpectedOutcome,
  type EvaluationRecord,
} from "./assertions.js";

type Diet = "veg" | "jain" | "eggetarian" | "nonveg";

interface IntentProfile {
  diet: Diet;
  allergens: string[];
  city: string;
  budget?: number;
}

interface EvaluationIntent {
  id: number;
  profile: IntentProfile;
  text: string;
  expect: ExpectedOutcome;
}

interface TokenUsage {
  inputTokens: number;
  outputTokens: number;
  totalTokens: number;
}

interface ToolMetrics {
  totalCalls: number;
  successfulCalls: number;
  failedCalls: number;
  tools: Array<{
    toolName: string;
    status: string;
  }>;
}

type FailureStage =
  | "token_generation"
  | "chat_execution"
  | "evaluation";

class ApiRequestError extends Error {
  constructor(
    message: string,
    public readonly httpStatus: number,
    public readonly contentType: string | null,
    public readonly responseBody: string,
  ) {
    super(message);
    this.name = "ApiRequestError";
  }
}

interface EvaluationResult {
  intentId: number;
  input: string;
  reply: string | null;
  conversationId: string | null;
  latencyMs: number;
  success: boolean;
  httpStatus: number | null;
  failureStage: FailureStage | null;
  responseContentType: string | null;
  tokenUsage: TokenUsage | null;
  toolMetrics: ToolMetrics | null;
  assertions: AssertionResult[];
  error: string | null;
}

const COMMERCE_API_BASE_URL =
  process.env.COMMERCE_API_URL;

const GENIE_AI_BASE_URL =
  process.env.GENIE_AI_BASE_URL;

const DATASET_PATH = path.resolve(
  process.cwd(),
  "../dataset/intents.json",
);

const REPORT_DIR = path.resolve(
  process.cwd(),
  "evaluation/reports",
);

function validateConfig(): void {
  if (!COMMERCE_API_BASE_URL || !GENIE_AI_BASE_URL) {
    throw new Error(
      "Missing COMMERCE_API_URL or GENIE_AI_BASE_URL in .env",
    );
  }
}

/**
 * Safely parses API responses.
 * Captures HTML errors and invalid JSON without crashing
 * with an unhelpful JSON parsing exception.
 */
async function readApiResponse(
  response: Response,
): Promise<{
  data: Record<string, any> | null;
  contentType: string | null;
  body: string;
}> {
  const contentType =
    response.headers.get("content-type");

  const body = await response.text();

  let data: Record<string, any> | null = null;

  try {
    const parsed: unknown = JSON.parse(body);

    if (
      parsed !== null &&
      typeof parsed === "object" &&
      !Array.isArray(parsed)
    ) {
      data = parsed as Record<string, any>;
    }
  } catch {
    // Preserve the original response for diagnostics.
  }

  return {
    data,
    contentType,
    body,
  };
}

function createApiError(
  operation: string,
  response: Response,
  contentType: string | null,
  body: string,
): ApiRequestError {
  const preview = body
    .replace(/\s+/g, " ")
    .slice(0, 500);

  let reason = "Unexpected API response";

  if (body.trim().startsWith("<")) {
    reason = "Server returned HTML instead of JSON";
  } else if (!contentType?.includes("application/json")) {
    reason = "Response content-type is not JSON";
  }

  return new ApiRequestError(
    `${operation} failed | HTTP ${response.status} | ${reason} | Content-Type: ${
      contentType ?? "unknown"
    } | Body: ${preview || "(empty response)"}`,
    response.status,
    contentType,
    preview,
  );
}

async function loadIntents(): Promise<EvaluationIntent[]> {
  const rawData = await fs.readFile(
    DATASET_PATH,
    "utf-8",
  );

  const intents = JSON.parse(
    rawData,
  ) as EvaluationIntent[];

  if (!Array.isArray(intents) || intents.length === 0) {
    throw new Error(
      "Dataset is empty or has an invalid format.",
    );
  }

  return intents;
}

async function generateEvalToken(
  profile: IntentProfile,
): Promise<string> {
  const response = await fetch(
    `${COMMERCE_API_BASE_URL}/api/eval/token`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        diet: profile.diet,
        allergens: profile.allergens ?? [],
        city: profile.city,
        budget: profile.budget ?? 500,
      }),
      signal: AbortSignal.timeout(30_000),
    },
  );

  const {
    data,
    contentType,
    body,
  } = await readApiResponse(response);

  if (!response.ok || !data?.token) {
    throw createApiError(
      "Token generation",
      response,
      contentType,
      body,
    );
  }

  return data.token as string;
}

async function executeChat(
  message: string,
  token: string,
): Promise<{
  reply: string;
  conversationId: string;
  tokenUsage: TokenUsage | null;
  toolMetrics: ToolMetrics | null;
  httpStatus: number;
  contentType: string | null;
}> {
  const response = await fetch(
    `${GENIE_AI_BASE_URL}/api/v1/chat`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ message }),
      signal: AbortSignal.timeout(120_000),
    },
  );

  const {
    data,
    contentType,
    body,
  } = await readApiResponse(response);

  if (
    !response.ok ||
    data?.success !== true ||
    typeof data?.data?.reply !== "string"
  ) {
    throw createApiError(
      "Chat request",
      response,
      contentType,
      body,
    );
  }

  return {
    reply: data.data.reply,
    conversationId: data.data.conversationId ?? "",
    tokenUsage:
      data.data.evaluation?.tokenUsage ?? null,
    toolMetrics:
      data.data.evaluation?.toolMetrics ?? null,
    httpStatus: response.status,
    contentType,
  };
}

async function evaluateIntent(
  intent: EvaluationIntent,
): Promise<EvaluationResult> {
  const startTime = performance.now();

  let failureStage: FailureStage = "token_generation";

  try {
    // Generate a fresh user token for every test.
    const token = await generateEvalToken(
      intent.profile,
    );

    failureStage = "chat_execution";

    // Each test starts with an independent conversation.
    const chatResult = await executeChat(
      intent.text,
      token,
    );

    failureStage = "evaluation";

    const record: EvaluationRecord = {
      intentId: intent.id,
      reply: chatResult.reply,
      success: true,
      toolMetrics: chatResult.toolMetrics,
    };

    const assertions = evaluateAssertions(
      intent.expect,
      record,
    );

    return {
      intentId: intent.id,
      input: intent.text,
      reply: chatResult.reply,
      conversationId: chatResult.conversationId,
      latencyMs: Math.round(
        performance.now() - startTime,
      ),
      success: true,
      httpStatus: chatResult.httpStatus,
      failureStage: null,
      responseContentType: chatResult.contentType,
      tokenUsage: chatResult.tokenUsage,
      toolMetrics: chatResult.toolMetrics,
      assertions,
      error: null,
    };
  } catch (error) {
    const apiError =
      error instanceof ApiRequestError
        ? error
        : null;

    return {
      intentId: intent.id,
      input: intent.text,
      reply: null,
      conversationId: null,
      latencyMs: Math.round(
        performance.now() - startTime,
      ),
      success: false,
      httpStatus: apiError?.httpStatus ?? null,
      failureStage,
      responseContentType:
        apiError?.contentType ?? null,
      tokenUsage: null,
      toolMetrics: null,
      assertions: [],
      error:
        error instanceof Error
          ? error.message
          : "Unknown evaluation error",
    };
  }
}

async function saveReport(
  results: EvaluationResult[],
): Promise<string> {
  await fs.mkdir(REPORT_DIR, {
    recursive: true,
  });

  const timestamp = new Date()
    .toISOString()
    .replace(/[:.]/g, "-");

  const reportPath = path.join(
    REPORT_DIR,
    `evaluation-${timestamp}.json`,
  );

  const allAssertions = results.flatMap(
    (result) => result.assertions,
  );

  const passedAssertions = allAssertions.filter(
    (item) => item.status === "PASS",
  ).length;

  const failedAssertions = allAssertions.filter(
    (item) => item.status === "FAIL",
  ).length;

  const unverifiedAssertions = allAssertions.filter(
    (item) => item.status === "NOT_VERIFIABLE",
  ).length;

  const totalLatency = results.reduce(
    (sum, result) => sum + result.latencyMs,
    0,
  );

  const successfulResults = results.filter(
    (result) => result.success,
  );

  const totalTokens = successfulResults.reduce(
    (sum, result) =>
      sum + (result.tokenUsage?.totalTokens ?? 0),
    0,
  );

  const totalToolCalls = successfulResults.reduce(
    (sum, result) =>
      sum + (result.toolMetrics?.totalCalls ?? 0),
    0,
  );

  const report = {
    generatedAt: new Date().toISOString(),

    totalIntents: results.length,

    successfulRequests: successfulResults.length,

    failedRequests: results.filter(
      (result) => !result.success,
    ).length,

    averageLatencyMs:
      results.length > 0
        ? Math.round(totalLatency / results.length)
        : 0,

    totalTokens,

    totalToolCalls,

    failureBreakdown: {
      tokenGeneration: results.filter(
        (result) => result.failureStage === "token_generation",
      ).length,

      chatExecution: results.filter(
        (result) => result.failureStage === "chat_execution",
      ).length,

      evaluation: results.filter(
        (result) => result.failureStage === "evaluation",
      ).length,
    },

    assertionSummary: {
      total: allAssertions.length,
      passed: passedAssertions,
      failed: failedAssertions,
      notVerifiable: unverifiedAssertions,
    },

    results,
  };

  await fs.writeFile(
    reportPath,
    JSON.stringify(report, null, 2),
    "utf-8",
  );

  return reportPath;
}

async function main(): Promise<void> {
  validateConfig();

  console.log(
    "\nStarting Twiggy Genie M6 Evaluation\n",
  );

  const intents = await loadIntents();

  console.log(
    `Loaded ${intents.length} test intents.\n`,
  );

  const results: EvaluationResult[] = [];

  // Sequential execution protects local services.
  for (const intent of intents) {
    console.log(
      `[${intent.id}/${intents.length}] Evaluating intent...`,
    );

    const result = await evaluateIntent(intent);

    results.push(result);

    console.log(
      `Request: ${result.success ? "SUCCESS" : "FAILED"}`,
    );

    console.log(
      `Latency: ${result.latencyMs} ms`,
    );

    if (result.httpStatus !== null) {
      console.log(
        `HTTP Status: ${result.httpStatus}`,
      );
    }

    if (result.failureStage) {
      console.log(
        `Failure Stage: ${result.failureStage}`,
      );
    }

    const passed = result.assertions.filter(
      (item) => item.status === "PASS",
    ).length;

    const failed = result.assertions.filter(
      (item) => item.status === "FAIL",
    ).length;

    const unverified = result.assertions.filter(
      (item) => item.status === "NOT_VERIFIABLE",
    ).length;

    console.log(
      `Assertions: ${passed} passed | ${failed} failed | ${unverified} not verifiable`,
    );

    if (result.error) {
      console.error(`Error: ${result.error}`);
    }

    console.log("----------------------------------");
  }

  const reportPath = await saveReport(results);

  const allAssertions = results.flatMap(
    (result) => result.assertions,
  );

  const successfulRequests = results.filter(
    (result) => result.success,
  ).length;

  const failedRequests = results.length - successfulRequests;

  console.log(
    "\n========== M6 EVALUATION ==========",
  );

  console.log(`Total tests: ${results.length}`);

  console.log(
    `Successful requests: ${successfulRequests}`,
  );

  console.log(
    `Failed requests: ${failedRequests}`,
  );

  console.log(
    `Assertions passed: ${
      allAssertions.filter(
        (item) => item.status === "PASS",
      ).length
    }`,
  );

  console.log(
    `Assertions failed: ${
      allAssertions.filter(
        (item) => item.status === "FAIL",
      ).length
    }`,
  );

  console.log(
    `Not verifiable: ${
      allAssertions.filter(
        (item) => item.status === "NOT_VERIFIABLE",
      ).length
    }`,
  );

  console.log(
    `Token generation failures: ${
      results.filter(
        (result) => result.failureStage === "token_generation",
      ).length
    }`,
  );

  console.log(
    `Chat execution failures: ${
      results.filter(
        (result) => result.failureStage === "chat_execution",
      ).length
    }`,
  );

  console.log(`Report saved: ${reportPath}`);
}

main().catch((error) => {
  console.error(
    "Evaluation runner failed:",
    error,
  );

  process.exitCode = 1;
});
