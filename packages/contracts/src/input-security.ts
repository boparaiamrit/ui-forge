/**
 * L0 — Zero-Dependency Adversarial Input Security & Payload Guard (`input-security.ts`)
 *
 * Enforces `specs/scaling.yaml#inputCeilings` identically across REST, gRPC-Web,
 * Navree API, and worker boundaries before business logic executes:
 *  - Oversized JSON payload refusal (`413 PAYLOAD_TOO_LARGE`)
 *  - Deeply nested JSON DoS refusal (`400 JSON_TOO_DEEP`)
 *  - Prototype-pollution key refusal (`__proto__`, `prototype`, `constructor`)
 *  - XSS / `<script>` / `javascript:` / event-handler / null-byte refusal on plain-text fields
 *  - Bounded pagination refusal (`BE-7`: `pageSize > 100`)
 *  - Acyclic manager hierarchy verification (`INV-REC-03`)
 */

export class InputSecurityError extends Error {
  readonly httpStatus: number;
  readonly grpcStatus: string;
  readonly code: string;
  readonly fieldErrors?: Record<string, string>;

  constructor(args: {
    httpStatus: number;
    grpcStatus: string;
    code: string;
    message: string;
    fieldErrors?: Record<string, string>;
  }) {
    super(args.message);
    this.name = 'InputSecurityError';
    this.httpStatus = args.httpStatus;
    this.grpcStatus = args.grpcStatus;
    this.code = args.code;
    this.fieldErrors = args.fieldErrors;
  }
}

export const DEFAULT_INPUT_CEILINGS = {
  maxJsonBodyBytes: 65_536,
  maxJsonNestingDepth: 16,
  maxStringFieldChars: 4_000,
  maxListPageSize: 100,
} as const;

const FORBIDDEN_KEYS = new Set(['__proto__', 'prototype', 'constructor']);
const UNSAFE_SCRIPT_RE = /<\s*\/?\s*script\b|javascript\s*:|on[a-z]+\s*=|<\s*iframe\b|\u0000/i;

export function assertPayloadByteLimit(rawBytes: number, maxBytes: number = DEFAULT_INPUT_CEILINGS.maxJsonBodyBytes): void {
  if (rawBytes > maxBytes) {
    throw new InputSecurityError({
      httpStatus: 413,
      grpcStatus: '3',
      code: 'PAYLOAD_TOO_LARGE',
      message: `Payload size (${rawBytes} bytes) exceeds maximum allowed (${maxBytes} bytes).`,
    });
  }
}

/** Parses raw JSON string while blocking oversized bodies, prototype pollution keys, and deep nesting DoS. */
export function parseSafeJsonPayload<T = Record<string, unknown>>(
  rawText: string,
  opts: { maxBytes?: number; maxDepth?: number } = {},
): T {
  const maxBytes = opts.maxBytes ?? DEFAULT_INPUT_CEILINGS.maxJsonBodyBytes;
  const maxDepth = opts.maxDepth ?? DEFAULT_INPUT_CEILINGS.maxJsonNestingDepth;
  const byteLen = new TextEncoder().encode(rawText).length;
  assertPayloadByteLimit(byteLen, maxBytes);

  if (/"(?:__proto__|prototype|constructor)"\s*:/.test(rawText)) {
    throw new InputSecurityError({
      httpStatus: 400,
      grpcStatus: '3',
      code: 'PROTOTYPE_POLLUTION_BLOCKED',
      message: 'Forbidden object key (__proto__, prototype, or constructor) rejected.',
    });
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(rawText);
  } catch {
    throw new InputSecurityError({
      httpStatus: 400,
      grpcStatus: '3',
      code: 'INVALID_JSON',
      message: 'Malformed JSON request body.',
    });
  }

  const walk = (val: unknown, depth: number) => {
    if (depth > maxDepth) {
      throw new InputSecurityError({
        httpStatus: 400,
        grpcStatus: '3',
        code: 'JSON_TOO_DEEP',
        message: `JSON nesting depth exceeds maximum allowed (${maxDepth}).`,
      });
    }
    if (!val || typeof val !== 'object') return;
    if (Array.isArray(val)) {
      for (const item of val) walk(item, depth + 1);
      return;
    }
    for (const k of Object.keys(val as Record<string, unknown>)) {
      if (FORBIDDEN_KEYS.has(k)) {
        throw new InputSecurityError({
          httpStatus: 400,
          grpcStatus: '3',
          code: 'PROTOTYPE_POLLUTION_BLOCKED',
          message: `Forbidden key "${k}" rejected.`,
        });
      }
      walk((val as Record<string, unknown>)[k], depth + 1);
    }
  };

  walk(parsed, 1);
  return parsed as T;
}

/** Validates plain-text user fields (names, summaries, departments) against script/XSS injection & length DoS. */
export function assertSafePlainText(
  value: string,
  field: string,
  maxChars: number = DEFAULT_INPUT_CEILINGS.maxStringFieldChars,
): string {
  const trimmed = value.trim();
  if (trimmed.length > maxChars) {
    throw new InputSecurityError({
      httpStatus: 400,
      grpcStatus: '3',
      code: 'FIELD_TOO_LONG',
      message: `Field "${field}" exceeds maximum length (${maxChars} chars).`,
      fieldErrors: { [field]: `Maximum ${maxChars} characters allowed.` },
    });
  }
  if (UNSAFE_SCRIPT_RE.test(trimmed)) {
    throw new InputSecurityError({
      httpStatus: 400,
      grpcStatus: '3',
      code: 'UNSAFE_INPUT',
      message: `Field "${field}" contains disallowed script or executable URI content.`,
      fieldErrors: { [field]: 'Disallowed script, HTML tag, or javascript: URI detected.' },
    });
  }
  return trimmed;
}

/** Enforces Superdev BE-7 bounded pagination (`1 <= pageSize <= 100`). */
export function assertBoundedPageSize(pageSize: number, max: number = DEFAULT_INPUT_CEILINGS.maxListPageSize): number {
  if (!Number.isFinite(pageSize) || pageSize < 1 || pageSize > max) {
    throw new InputSecurityError({
      httpStatus: 400,
      grpcStatus: '3',
      code: 'INVALID_ARGUMENT',
      message: `pageSize (${pageSize}) must be between 1 and ${max} (BE-7).`,
      fieldErrors: { pageSize: `Must be between 1 and ${max}.` },
    });
  }
  return Math.floor(pageSize);
}

/** Enforces INV-REC-03: rejects self-manager or circular manager chains (`A -> B -> A`). */
export function assertNoHierarchyCycle(
  managerByNodeId: ReadonlyMap<string, string | null>,
  nodeId: string,
  proposedManagerId: string | null,
): void {
  if (!proposedManagerId) return;
  if (proposedManagerId === nodeId) {
    throw new InputSecurityError({
      httpStatus: 400,
      grpcStatus: '3',
      code: 'MANAGER_CYCLE',
      message: `INV-REC-03: Node "${nodeId}" cannot report to itself.`,
      fieldErrors: { managerId: 'A person cannot be their own manager.' },
    });
  }
  const visited = new Set<string>([nodeId]);
  let cursor: string | null | undefined = proposedManagerId;
  while (cursor) {
    if (visited.has(cursor)) {
      throw new InputSecurityError({
        httpStatus: 400,
        grpcStatus: '3',
        code: 'MANAGER_CYCLE',
        message: `INV-REC-03: Assigning "${proposedManagerId}" as manager of "${nodeId}" creates a cycle.`,
        fieldErrors: { managerId: 'Manager assignment would create a circular reporting hierarchy.' },
      });
    }
    visited.add(cursor);
    cursor = managerByNodeId.get(cursor) ?? null;
  }
}
