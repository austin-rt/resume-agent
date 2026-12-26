import module from "node:module";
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

/** ONNX Runtime ships no native build for Intel Macs since 1.24, so there its WebAssembly build runs the models. */
const USE_WASM = process.platform === "darwin" && process.arch === "x64";

/** WebAssembly has 4 GB of memory at most, and a batch of 240 long texts needs more. */
const BATCH_SIZE = USE_WASM ? 64 : Infinity;

let transformers: Promise<typeof import("@huggingface/transformers")> | undefined;

function loadTransformers() {
  return (transformers ??= USE_WASM ? loadOnWasm() : import("@huggingface/transformers"));
}

async function loadOnWasm() {
  // Transformers.js imports onnxruntime-node whichever runtime it is told to use, so the import itself is redirected.
  const redirect = module.registerHooks({
    resolve: (specifier, context, next) => next(specifier === "onnxruntime-node" ? "onnxruntime-web" : specifier, context),
  });
  try {
    const library = await import("@huggingface/transformers");
    // It points the WebAssembly files at a CDN, which Node cannot import from. Unset, the installed ones load.
    library.env.backends.onnx.wasm!.wasmPaths = undefined;
    return library;
  } finally {
    redirect.deregister();
  }
}

export async function inBatches<T, R>(items: T[], size: number, run: (batch: T[]) => Promise<R[]>): Promise<R[]> {
  const results: R[] = [];
  for (let i = 0; i < items.length; i += size) results.push(...await run(items.slice(i, i + size)));
  return results;
}

/** Runs bge-small locally through transformers.js. Downloads the model (about 35 MB) on first use. */
export function localEmbedder(): Embedder {
  let extractor: Promise<any> | undefined;
  return {
    async embed(texts, kind) {
      if (!texts.length) return [];
      const { pipeline } = await loadTransformers();
      extractor ??= pipeline("feature-extraction", EMBEDDING_MODEL, { dtype: "q8" });
      const embedder = await extractor;
      const input = kind === "query" ? texts.map((t) => QUERY_PREFIX + t) : texts;
      const vectors = await inBatches(input, BATCH_SIZE, async (batch) =>
        (await embedder(batch, { pooling: "cls", normalize: true })).tolist() as number[][]);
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
      const { AutoTokenizer, AutoModelForSequenceClassification } = await loadTransformers();
      loaded ??= Promise.all([
        AutoTokenizer.from_pretrained(RERANK_MODEL),
        AutoModelForSequenceClassification.from_pretrained(RERANK_MODEL, { dtype: "q8" }),
      ]);
      const [tokenizer, model] = await loaded;
      return inBatches(documents, BATCH_SIZE, async (batch) => {
        const inputs = tokenizer(new Array(batch.length).fill(query), {
          text_pair: batch,
          padding: true,
          truncation: true,
        });
        const { logits } = await model(inputs);
        return (logits.tolist() as number[][]).map((row) => row[0]);
      });
    },
  };
}
