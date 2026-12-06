import { PGlite } from "@electric-sql/pglite";
import { vector } from "@electric-sql/pglite-pgvector";

/** The subset of a Postgres client the store needs. PGlite locally; a hosted Postgres client can match it. */
export interface Sql {
  query<T = Record<string, unknown>>(text: string, params?: unknown[]): Promise<{ rows: T[] }>;
  exec(text: string): Promise<unknown>;
}

export const EMBEDDING_DIMS = 384;

export const SCHEMA = `
create extension if not exists vector;

create table if not exists profile (
  owner text primary key,
  data jsonb not null default '{}',
  updated_at timestamptz not null default now()
);

create table if not exists roles (
  id text primary key,
  owner text not null,
  org text not null,
  titles text[] not null,
  start_month text not null,
  end_month text,
  location text,
  employment text not null,
  context text,
  created_at timestamptz not null default now()
);
create index if not exists roles_owner on roles (owner);

create table if not exists entries (
  id text primary key,
  owner text not null,
  role_id text references roles (id) on delete set null,
  kind text not null,
  text text not null,
  message text,
  tags text[] not null default '{}',
  numbers text not null default 'none',
  source text,
  status text not null default 'draft',
  search_text text not null,
  tsv tsvector generated always as (to_tsvector('english', search_text)) stored,
  embedding vector(${EMBEDDING_DIMS}),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists entries_owner on entries (owner);
create index if not exists entries_tsv on entries using gin (tsv);
create index if not exists entries_embedding on entries using hnsw (embedding vector_cosine_ops);

create table if not exists evidence (
  id text primary key,
  owner text not null,
  source_type text not null,
  source_ref text not null,
  org text,
  occurred_at timestamptz,
  title text not null,
  body text,
  metadata jsonb not null default '{}',
  search_text text not null,
  tsv tsvector generated always as (to_tsvector('english', search_text)) stored,
  embedding vector(${EMBEDDING_DIMS}),
  created_at timestamptz not null default now(),
  unique (owner, source_type, source_ref)
);
create index if not exists evidence_owner on evidence (owner);
create index if not exists evidence_tsv on evidence using gin (tsv);
create index if not exists evidence_embedding on evidence using hnsw (embedding vector_cosine_ops);

create table if not exists applications (
  id text primary key,
  owner text not null,
  company text not null,
  role text not null,
  url text,
  listing text,
  analysis text,
  resume_md text,
  resume_html text,
  cover_letter text,
  notes text,
  status text not null default 'decoded',
  fit text,
  verdict text,
  method text,
  follow_up text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists applications_owner on applications (owner);
`;

/** Opens a local PGlite database (in memory when dataDir is undefined) with the schema applied. */
export async function openLocalDb(dataDir?: string): Promise<Sql> {
  const db = await PGlite.create(dataDir, { extensions: { vector } });
  await db.exec(SCHEMA);
  return db;
}
