import assert from "node:assert/strict";
import { afterEach, test, mock } from "node:test";
import type { NextFunction, Request, Response } from "express";

import { errorHandler } from "../src/middlewares/errorHandler.js";

function createMockResponse() {
  const res = {
    statusCode: 0,
    body: undefined as unknown,
    status(code: number) {
      res.statusCode = code;
      return res;
    },
    json(body: unknown) {
      res.body = body;
      return res;
    },
  };

  return res;
}

function runErrorHandler(error: unknown) {
  const res = createMockResponse();
  mock.method(console, "error", () => {});

  errorHandler(
    error as Error,
    {} as Request,
    res as unknown as Response,
    (() => {}) as NextFunction,
  );

  return res;
}

afterEach(() => {
  mock.restoreAll();
});

test("error handler returns a safe 4xx message", () => {
  const res = runErrorHandler({
    statusCode: 400,
    message: "Bad input.",
  });

  assert.equal(res.statusCode, 400);
  assert.deepEqual(res.body, {
    success: false,
    message: "Bad input.",
  });
});

test("error handler hides 5xx error details", () => {
  const res = runErrorHandler({
    statusCode: 500,
    message: "Sensitive database details",
  });

  assert.equal(res.statusCode, 500);
  assert.deepEqual(res.body, {
    success: false,
    message: "Internal server error.",
  });
});

test("error handler returns invalid body message for malformed JSON", () => {
  const res = runErrorHandler({
    status: 400,
    type: "entity.parse.failed",
    message: "Unexpected token in JSON",
  });

  assert.equal(res.statusCode, 400);
  assert.deepEqual(res.body, {
    success: false,
    message: "Invalid request body.",
  });
});

test("error handler returns too-large message for oversized bodies", () => {
  const res = runErrorHandler({
    status: 413,
    type: "entity.too.large",
    message: "request entity too large",
  });

  assert.equal(res.statusCode, 413);
  assert.deepEqual(res.body, {
    success: false,
    message: "Request body is too large.",
  });
});

test("error handler falls back to 500 for invalid status codes", () => {
  const res = runErrorHandler({
    statusCode: 999,
    message: "Invalid status",
  });

  assert.equal(res.statusCode, 500);
  assert.deepEqual(res.body, {
    success: false,
    message: "Internal server error.",
  });
});

test("error handler uses a fallback message when a 4xx error has no message", () => {
  const res = runErrorHandler({
    statusCode: 400,
    message: "",
  });

  assert.equal(res.statusCode, 400);
  assert.deepEqual(res.body, {
    success: false,
    message: "Request could not be processed.",
  });
});
