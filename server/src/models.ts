import { EMBEDDING_DIMS } from "./db.js";

export interface Embedder {
  embed(texts: string[], kind: "query" | "document"): Promise<number[][]>;
}

export interface Reranker {
  /** Higher is more relevant. One score per document. */
  score(query: string, documents: string[]): Promise<number[]>;
}

const EMBEDDING_MODEL = "Xenova/bge-small-en-v1.5";
const RERANK_MODEL = "Xenova/ms-marco-MiniLM-L-6-v2";
// bge models expect this prefix on queries and none on documents (model card, "Usage").
const QUERY_PREFIX = "Represent this sentence for searching relevant passages: ";

/** Runs bge-small locally through transformers.js. Downloads the model (about 35 MB) on first use. */
export function localEmbedder(): Embedder {
  let extractor: Promise<any> | undefined;
  return {
    async embed(texts, kind) {
      if (!texts.length) return [];
      const { pipeline } = await import("@huggingface/transformers");
      extractor ??= pipeline("feature-extraction", EMBEDDING_MODEL, { dtype: "q8" });
      const input = kind === "query" ? texts.map((t) => QUERY_PREFIX + t) : texts;
      const output = await (await extractor)(input, { pooling: "cls", normalize: true });
      const vectors = output.tolist() as number[][];
      if (vectors[0].length !== EMBEDDING_DIMS) throw new Error(`Expected ${EMBEDDING_DIMS} dims, got ${vectors[0].length}`);
      return vectors;
    },
  };
}

/** Runs a MiniLM cross-encoder locally through transformers.js. Downloads the model (about 23 MB) on first use. */
export function localReranker(): Reranker {
  let loaded: Promise<[any, any]> | undefined;
  return {
    async score(query, documents) {
      if (!documents.length) return [];
      const { AutoTokenizer, AutoModelForSequenceClassification } = await import("@huggingface/transformers");
      loaded ??= Promise.all([
        AutoTokenizer.from_pretrained(RERANK_MODEL),
        AutoModelForSequenceClassification.from_pretrained(RERANK_MODEL, { dtype: "q8" }),
      ]);
      const [tokenizer, model] = await loaded;
      const inputs = tokenizer(new Array(documents.length).fill(query), {
        text_pair: documents,
        padding: true,
        truncation: true,
      });
      const { logits } = await model(inputs);
      return (logits.tolist() as number[][]).map((row) => row[0]);
    },
  };
}
