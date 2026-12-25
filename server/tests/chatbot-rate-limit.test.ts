import assert from "node:assert/strict";
import { EventEmitter } from "node:events";
import { afterEach, test, mock } from "node:test";
import type { NextFunction, Request, Response } from "express";

import { gemini } from "../src/config/gemini.js";
import { createRateLimiter } from "../src/middlewares/rateLimit.js";
import { handleChatbotMessage } from "../src/modules/chatbot/chatbot.controller.js";

function createRateLimitResponse() {
  const res = {
    statusCode: 0,
    body: undefined as unknown,
    headers: {} as Record<string, unknown>,
    locals: {} as Record<string, unknown>,
    status(code: number) {
      res.statusCode = code;
      return res;
    },
    json(body: unknown) {
      res.body = body;
      return res;
    },
    setHeader(name: string, value: unknown) {
      res.headers[name] = value;
    },
  };

  return res;
}

function createStreamingResponse() {
  const emitter = new EventEmitter();
  const res = {
    writableEnded: false,
    destroyed: false,
    statusCode: 0,
    jsonBody: undefined as unknown,
    headers: {} as Record<string, unknown>,
    writes: [] as string[],
    locals: {} as Record<string, unknown>,
    on: emitter.on.bind(emitter),
    off: emitter.off.bind(emitter),
    status(code: number) {
      res.statusCode = code;
      return res;
    },
    json(body: unknown) {
      res.jsonBody = body;
      res.writableEnded = true;
      return res;
    },
    setHeader(name: string, value: unknown) {
      res.headers[name] = value;
    },
    flushHeaders() {},
    write(chunk: string) {
      res.writes.push(chunk);
      return true;
    },
    end() {
      res.writableEnded = true;
    },
  };

  return res;
}

afterEach(() => {
  mock.restoreAll();
});

test("chatbot rejects missing, blank, and too-long messages", async () => {
  const cases = [
    {
      body: {},
      message: "Enter a message.",
    },
    {
      body: { message: "   " },
      message: "Enter a message.",
    },
    {
      body: { message: "a".repeat(501) },
      message: "Message must be 500 characters or fewer.",
    },
  ];

  for (const testCase of cases) {
    const res = createStreamingResponse();

    await handleChatbotMessage(
      { body: testCase.body } as Request,
      res as unknown as Response,
    );

    assert.equal(res.statusCode, 400);
    assert.deepEqual(res.jsonBody, {
      success: false,
      message: testCase.message,
    });
  }
});

test("chatbot rate limiter allows ten requests per IP and rejects the next", () => {
  const limiter = createRateLimiter({
    windowMs: 60 * 1000,
    limit: 10,
    message: "Too many chatbot requests. Please try again later.",
    keyPrefix: "ip",
  });
  const req = { ip: "203.0.113.10" } as Request;
  const firstResponse = createRateLimitResponse();
  let passed = 0;

  for (let count = 0; count < 10; count += 1) {
    limiter(
      req,
      firstResponse as unknown as Response,
      (() => {
        passed += 1;
      }) as NextFunction,
    );
  }

  assert.equal(passed, 10);
  assert.equal(firstResponse.statusCode, 0);

  const blockedResponse = createRateLimitResponse();
  limiter(
    req,
    blockedResponse as unknown as Response,
    (() => {
      passed += 1;
    }) as NextFunction,
  );

  assert.equal(passed, 10);
  assert.equal(blockedResponse.statusCode, 429);
  assert.deepEqual(blockedResponse.body, {
    success: false,
    message: "Too many chatbot requests. Please try again later.",
  });
  assert.ok(Number(blockedResponse.headers["Retry-After"]) >= 1);

  const otherIpResponse = createRateLimitResponse();
  limiter(
    { ip: "203.0.113.11" } as Request,
    otherIpResponse as unknown as Response,
    (() => {
      passed += 1;
    }) as NextFunction,
  );

  assert.equal(passed, 11);
  assert.equal(otherIpResponse.statusCode, 0);
});

test("rate limiter separates authenticated users by user id", () => {
  const limiter = createRateLimiter({
    windowMs: 15 * 60 * 1000,
    limit: 1,
    message: "Limit reached.",
    keyPrefix: "avatar",
    useAuthenticatedUser: true,
  });
  let passed = 0;
  const next = () => {
    passed += 1;
  };

  const firstResponse = createRateLimitResponse();
  firstResponse.locals.authUser = { authUserId: "user-1" };
  limiter(
    { ip: "203.0.113.1" } as Request,
    firstResponse as unknown as Response,
    next as NextFunction,
  );

  const secondResponse = createRateLimitResponse();
  secondResponse.locals.authUser = { authUserId: "user-1" };
  limiter(
    { ip: "203.0.113.2" } as Request,
    secondResponse as unknown as Response,
    next as NextFunction,
  );

  const thirdResponse = createRateLimitResponse();
  thirdResponse.locals.authUser = { authUserId: "user-2" };
  limiter(
    { ip: "203.0.113.1" } as Request,
    thirdResponse as unknown as Response,
    next as NextFunction,
  );

  assert.equal(passed, 2);
  assert.equal(secondResponse.statusCode, 429);
  assert.equal(thirdResponse.statusCode, 0);
});

test("rate limiter allows requests again after the window resets", async () => {
  const limiter = createRateLimiter({
    windowMs: 20,
    limit: 1,
    message: "Too many requests.",
  });
  const req = { ip: "203.0.113.20" } as Request;
  let passed = 0;
  const next = () => {
    passed += 1;
  };

  limiter(
    req,
    createRateLimitResponse() as unknown as Response,
    next as NextFunction,
  );
  limiter(
    req,
    createRateLimitResponse() as unknown as Response,
    next as NextFunction,
  );

  assert.equal(passed, 1);

  await new Promise((resolve) => setTimeout(resolve, 30));

  limiter(
    req,
    createRateLimitResponse() as unknown as Response,
    next as NextFunction,
  );

  assert.equal(passed, 2);
});

test("chatbot limits concurrent streams to five", async () => {
  let releaseStreams = () => {};
  const streamGate = new Promise<void>((resolve) => {
    releaseStreams = resolve;
  });

  mock.method(gemini.models, "generateContentStream", (async () => {
    await streamGate;

    return {
      async *[Symbol.asyncIterator]() {
        yield { text: "Hello" };
      },
    };
  }) as unknown as typeof gemini.models.generateContentStream);

  const activeResponses = Array.from({ length: 5 }, () =>
    createStreamingResponse(),
  );
  const pendingRequests = activeResponses.map((res) =>
    handleChatbotMessage(
      { body: { message: "Hello" } } as Request,
      res as unknown as Response,
    ),
  );

  const busyResponse = createStreamingResponse();
  await handleChatbotMessage(
    { body: { message: "Hello" } } as Request,
    busyResponse as unknown as Response,
  );

  assert.equal(busyResponse.statusCode, 429);
  assert.equal(busyResponse.headers["Retry-After"], "5");
  assert.deepEqual(busyResponse.jsonBody, {
    success: false,
    message: "The chatbot is busy. Please try again shortly.",
  });

  releaseStreams();
  await Promise.all(pendingRequests);

  assert.equal(activeResponses[0].statusCode, 200);
  assert.equal(
    activeResponses[0].headers["Content-Type"],
    "text/event-stream; charset=utf-8",
  );
  assert.ok(
    activeResponses[0].writes.some((chunk) =>
      chunk.includes('"type":"done"'),
    ),
  );
});

test("chatbot uses Bengali instructions when locale is bn", async () => {
  let systemInstruction = "";
  mock.method(gemini.models, "generateContentStream", (async (params: {
    config?: { systemInstruction?: string };
  }) => {
    systemInstruction = params.config?.systemInstruction ?? "";
    return {
      async *[Symbol.asyncIterator]() {
        yield { text: "হ্যালো" };
      },
    };
  }) as unknown as typeof gemini.models.generateContentStream);

  const res = createStreamingResponse();
  await handleChatbotMessage(
    { body: { message: "হ্যালো", locale: "bn" } } as Request,
    res as unknown as Response,
  );

  assert.equal(res.statusCode, 200);
  assert.ok(systemInstruction.includes("easy-to-understand Bengali"));
});

test("chatbot defaults to English instructions when locale is missing", async () => {
  let systemInstruction = "";
  mock.method(gemini.models, "generateContentStream", (async (params: {
    config?: { systemInstruction?: string };
  }) => {
    systemInstruction = params.config?.systemInstruction ?? "";
    return {
      async *[Symbol.asyncIterator]() {
        yield { text: "Hello" };
      },
    };
  }) as unknown as typeof gemini.models.generateContentStream);

  const res = createStreamingResponse();
  await handleChatbotMessage(
    { body: { message: "Hello" } } as Request,
    res as unknown as Response,
  );

  assert.equal(res.statusCode, 200);
  assert.ok(systemInstruction.includes("simple, natural English"));
});
