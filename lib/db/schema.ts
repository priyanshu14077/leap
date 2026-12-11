import {
  boolean,
  index,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  real,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";

/* ───────────── Users. Auth is added later; until then one local user owns all data. ───────────── */

export const users = pgTable("user", {
  id: text("id").primaryKey(),
  name: text("name"),
  email: text("email").unique(),
  image: text("image"),
  createdAt: timestamp("created_at", { mode: "date", withTimezone: true }).notNull().defaultNow(),
});

/* ───────────── App tables. Every row belongs to one user and cascades on delete. ───────────── */

const userId = () =>
  text("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" });
const createdAt = () => timestamp("created_at", { mode: "date", withTimezone: true }).notNull().defaultNow();

/** Uploaded resume PDFs. The file itself is in private object storage (lib/storage.ts). */
export const resumes = pgTable(
  "resume",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: userId(),
    blobPathname: text("blob_pathname").notNull(),
    filename: text("filename").notNull(),
    sizeBytes: integer("size_bytes").notNull(),
    pages: integer("pages").notNull(),
    createdAt: createdAt(),
  },
  (t) => [index("resume_user_idx").on(t.userId)],
);

/**
 * One row per user. `profile` holds the ProfileSchema JSON and is the only source of facts
 * about the user. `draft` holds an unconfirmed extraction; it is never read by evaluations.
 */
export const profiles = pgTable("profile", {
  userId: text("user_id")
    .primaryKey()
    .references(() => users.id, { onDelete: "cascade" }),
  draft: jsonb("draft"),
  profile: jsonb("profile"),
  targets: jsonb("targets"),
  sourceResumeId: uuid("source_resume_id").references(() => resumes.id, { onDelete: "set null" }),
  confirmedAt: timestamp("confirmed_at", { mode: "date", withTimezone: true }),
  updatedAt: timestamp("updated_at", { mode: "date", withTimezone: true }).notNull().defaultNow(),
});

/** A spreadsheet upload. Its rows are evaluations with batch_id set. */
export const batches = pgTable(
  "batch",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: userId(),
    filename: text("filename").notNull(),
    columns: jsonb("columns").$type<string[]>().notNull(),
    rowCount: integer("row_count").notNull(),
    createdAt: createdAt(),
  },
  (t) => [index("batch_user_idx").on(t.userId)],
);

export const evaluationStatus = pgEnum("evaluation_status", [
  "queued",
  "evaluating",
  "done",
  "needs_input",
  "failed",
]);
export const evaluationSource = pgEnum("evaluation_source", ["paste", "sheet", "ats"]);
export const decision = pgEnum("decision", ["Strong apply", "Apply", "Consider", "Skip"]);

export const evaluations = pgTable(
  "evaluation",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: userId(),
    batchId: uuid("batch_id").references(() => batches.id, { onDelete: "cascade" }),
    rowIndex: integer("row_index"),
    /** Per-user display number (LEAP-<seq>). Assigned once on insert so it never shifts when rows are deleted. */
    seq: integer("seq").notNull(),
    source: evaluationSource("source").notNull(),
    status: evaluationStatus("status").notNull().default("queued"),
    company: text("company"),
    role: text("role"),
    location: text("location"),
    url: text("url"),
    /** Sanitized JD text (output of postingGuard), the only JD text a model ever sees. */
    jdText: text("jd_text"),
    guardFlags: jsonb("guard_flags").$type<string[]>().notNull().default([]),
    /** Original spreadsheet cells, kept for the .xlsx export. */
    sourceRow: jsonb("source_row").$type<Record<string, string>>(),
    /** EvaluationSchema JSON, with total and caps recomputed in code. */
    result: jsonb("result"),
    total: real("total"),
    decision: decision("decision"),
    error: text("error"),
    createdAt: createdAt(),
    /** When a worker claimed the row; lets a restart tell a stuck row from one still running elsewhere. */
    startedAt: timestamp("started_at", { mode: "date", withTimezone: true }),
    evaluatedAt: timestamp("evaluated_at", { mode: "date", withTimezone: true }),
  },
  (t) => [
    index("evaluation_user_created_idx").on(t.userId, t.createdAt),
    index("evaluation_batch_idx").on(t.batchId, t.rowIndex),
  ],
);

export const atsKind = pgEnum("ats_kind", ["greenhouse", "lever", "ashby"]);

export const watchlist = pgTable(
  "watchlist_company",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: userId(),
    name: text("name").notNull(),
    ats: atsKind("ats").notNull(),
    slug: text("slug").notNull(),
    createdAt: createdAt(),
  },
  (t) => [uniqueIndex("watchlist_user_ats_slug_uq").on(t.userId, t.ats, t.slug)],
);

export const chatRole = pgEnum("chat_role", ["user", "assistant"]);

export const chatMessages = pgTable(
  "chat_message",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: userId(),
    evaluationId: uuid("evaluation_id")
      .notNull()
      .references(() => evaluations.id, { onDelete: "cascade" }),
    role: chatRole("role").notNull(),
    content: text("content").notNull(),
    createdAt: createdAt(),
  },
  (t) => [index("chat_eval_created_idx").on(t.evaluationId, t.createdAt)],
);

export const usageKind = pgEnum("usage_kind", ["extract", "evaluate", "chat"]);

/** One row per Claude request: the daily limits count these, and token usage is recorded. */
export const usageLog = pgTable(
  "usage_log",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: userId(),
    kind: usageKind("kind").notNull(),
    model: text("model").notNull(),
    inputTokens: integer("input_tokens").notNull().default(0),
    outputTokens: integer("output_tokens").notNull().default(0),
    cacheReadTokens: integer("cache_read_tokens").notNull().default(0),
    cacheWriteTokens: integer("cache_write_tokens").notNull().default(0),
    stopReason: text("stop_reason"),
    ok: boolean("ok").notNull().default(true),
    createdAt: createdAt(),
  },
  (t) => [index("usage_user_kind_created_idx").on(t.userId, t.kind, t.createdAt)],
);
