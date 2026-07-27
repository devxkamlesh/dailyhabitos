import { defineModule, section, t } from '@/content/authoring';

export default defineModule({
  slug: 'ai-coding-questions',
  title: 'AI Coding Questions',
  summary: 'Practical build prompts for AI roles. Each answer should be an architecture you could code on a whiteboard.',
  track: 'practice',
  badge: 'AQ',
  sections: [
    section('Build prompts', [
      t(
        'build-chatbot',
        'Build a chatbot',
        'Client sends the message list to a route handler, the server calls the model with a system prompt and streams tokens back, and each turn is persisted before the next request. Cover trimming history to fit the context window, abort on unmount, and a per-user rate limit.',
        { difficulty: 'intermediate', minutes: 30 },
      ),
      t(
        'streaming-chat',
        'Build streaming chat',
        'Return a ReadableStream (or SSE) from the route, read it on the client with the Fetch stream reader, append deltas to state, and persist the full message on completion. Handle abort, reconnect, and saving partial output when the connection drops.',
        { difficulty: 'intermediate' },
      ),
      t(
        'ai-summariser',
        'Build an AI summariser',
        'Chunk the input with overlap, summarise each chunk in parallel, then summarise the summaries (map-reduce). Cache by content hash, cap total tokens, and validate the output shape.',
        { difficulty: 'intermediate' },
      ),
      t(
        'connect-llm-api',
        'Connect an LLM API',
        'Server-side only so the key never ships. Timeouts, retry with exponential backoff on 429 and 5xx, token accounting per request, structured error handling, and a provider interface so you can swap models.',
      ),
      t(
        'design-ai-assistant',
        'Design an AI assistant',
        'Layers: UI, orchestration, tool registry, retrieval, model provider, persistence. Draw one request through all of them and name where auth, validation, cost limits, and logging sit.',
        { difficulty: 'advanced', minutes: 30 },
      ),
    ]),
    section('Explain prompts', [
      t(
        'explain-rag',
        'Explain RAG',
        'Ingest: load, chunk, embed, store with metadata. Query: embed the question, retrieve top-k with filters, optionally rerank, inject into the prompt with citations, generate. Say plainly that retrieval quality, not the model, decides output quality.',
        { difficulty: 'intermediate' },
      ),
      t(
        'explain-embeddings',
        'Explain embeddings',
        'Text becomes a fixed-length vector where meaning maps to direction, so cosine similarity approximates semantic similarity. Use one model consistently, normalise vectors, and index with HNSW for sub-linear search.',
        { difficulty: 'intermediate' },
      ),
      t(
        'function-calling',
        'Function calling',
        'Declare tools as JSON schemas, let the model choose one and emit arguments, validate those arguments with Zod, execute under the caller\'s permissions, and return the result for a follow-up turn. Never let the model decide authorisation.',
        { difficulty: 'intermediate' },
      ),
      t(
        'agent-workflows',
        'Agent workflows',
        'A plan-act-observe loop with persisted state. Production requires a step cap, a cost cap, idempotent tools, retries with backoff, structured traces, and human approval before irreversible actions.',
        { difficulty: 'advanced' },
      ),
      t(
        'prompt-optimisation',
        'Prompt optimisation',
        'Build a fixed eval set, change one variable at a time, and measure. Levers: sharper task definition, few-shot examples, explicit output schema, splitting one prompt into two calls, and moving stable instructions into the system prompt for caching.',
        { difficulty: 'advanced' },
      ),
    ]),
  ],
});
