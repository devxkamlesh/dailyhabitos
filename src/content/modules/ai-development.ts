import { defineModule, section, t } from '@/content/authoring';

export default defineModule({
  slug: 'ai-development',
  title: 'AI Development',
  summary: 'For a full stack AI role this is the differentiator. Be precise about embeddings, RAG, and tool calling.',
  track: 'ai',
  badge: 'AI',
  sections: [
    section('Concepts', [
      t('what-is-ai', 'What is AI?', 'Systems that perform tasks we associate with human intelligence. In practice today it means statistical models learned from data, not hand-written rules.'),
      t('machine-learning', 'Machine Learning', 'Learning a mapping from data rather than coding rules. Supervised (labelled), unsupervised (structure), and reinforcement (reward) are the three families.'),
      t('deep-learning', 'Deep Learning', 'Machine learning with multi-layer neural networks that learn their own features. Backpropagation plus gradient descent adjusts weights against a loss function.'),
      t('nlp', 'NLP', 'Getting machines to work with human language: classification, extraction, translation, summarisation, question answering. Transformers replaced most task-specific architectures.'),
      t(
        'llm',
        'LLM',
        'A transformer trained on large text corpora to predict the next token, then instruction-tuned and aligned. It has no memory between calls and no ground truth, which is why context and retrieval matter.',
        { difficulty: 'intermediate' },
      ),
      t(
        'transformer',
        'Transformer',
        'Architecture built on self-attention, so every token can attend to every other token in parallel. Attention cost grows quadratically with sequence length, which is what limits context windows.',
        { difficulty: 'advanced' },
      ),
      t(
        'token',
        'Token',
        'The unit a model reads and bills for, roughly three quarters of a word in English. Context windows, latency, and cost are all measured in tokens, so chunking strategy is an engineering decision.',
      ),
      t(
        'embedding',
        'Embedding',
        'A dense vector where semantic similarity becomes geometric proximity, usually compared with cosine similarity. Same model for indexing and querying, always, or the geometry does not line up.',
        { difficulty: 'intermediate' },
      ),
    ]),
    section('Building with models', [
      t(
        'vector-database',
        'Vector Database',
        'Stores embeddings with metadata and does approximate nearest-neighbour search (HNSW, IVF). pgvector keeps it in Postgres; Pinecone, Qdrant, and Weaviate are dedicated options. Metadata filtering matters as much as recall.',
        { difficulty: 'intermediate' },
      ),
      t(
        'rag',
        'RAG',
        'Retrieval Augmented Generation: chunk and embed your corpus, retrieve the top matches for a query, and put them in the prompt so the model answers from your data with citations. Grounds answers and avoids retraining. Quality is dominated by chunking and retrieval, not by the model.',
        { difficulty: 'intermediate', minutes: 30 },
      ),
      t(
        'prompt-engineering',
        'Prompt Engineering',
        'Clear role and task, explicit constraints, few-shot examples, a specified output format, and room to reason before answering. Version prompts like code and evaluate them against a fixed test set.',
      ),
      t(
        'fine-tuning',
        'Fine Tuning',
        'Further training on your examples to teach form, tone, or a narrow task. It does not reliably add knowledge, which is RAG\'s job. LoRA/QLoRA make it cheap by training small adapter matrices.',
        { difficulty: 'advanced' },
      ),
      t(
        'function-calling',
        'Function Calling',
        'You describe tools as JSON schemas, the model returns a structured call, your code executes it and feeds the result back. The model never runs anything: validate arguments and authorise the action server-side.',
        { difficulty: 'intermediate' },
      ),
      t(
        'mcp',
        'MCP',
        'Model Context Protocol, an open standard for exposing tools, resources, and prompts to any compatible client over stdio or HTTP. Write the server once instead of one adapter per assistant.',
        { difficulty: 'intermediate' },
      ),
      t(
        'ai-agents',
        'AI Agents',
        'A loop of plan, call a tool, observe, repeat until done. Production concerns are step limits, cost ceilings, retries, idempotent tools, and a human gate before anything destructive.',
        { difficulty: 'advanced' },
      ),
      t(
        'streaming',
        'Streaming responses',
        'Stream tokens over SSE or a ReadableStream so first paint is immediate. Handle abort on unmount, backpressure, and partial-message persistence so a dropped connection does not lose the turn.',
        { difficulty: 'intermediate' },
      ),
      t(
        'evaluation',
        'Evaluation and guardrails',
        'A fixed eval set with graded outputs, regression runs on prompt changes, schema validation on structured output, and input/output filtering. Without evals, prompt changes are superstition.',
        { difficulty: 'advanced' },
      ),
    ]),
    section('Tooling', [
      t('langchain', 'LangChain', 'Framework of composable chains, retrievers, memory, and tool abstractions with many integrations. Convenient scaffolding; the abstraction layers can obscure the actual prompt.'),
      t('langgraph', 'LangGraph', 'Graph-based agent orchestration with explicit nodes, edges, and persisted state, so loops, branches, and human-in-the-loop pauses are first class instead of emergent.', { difficulty: 'advanced' }),
      t('openai-api', 'OpenAI API', 'Chat completions and responses, streaming, tool calling, structured output via JSON schema, and embeddings. Watch token accounting and rate limits.'),
      t('anthropic-api', 'Anthropic API', 'Claude messages API with system prompts, tool use, streaming, and long context. Alternating user and assistant turns are the mental model.'),
      t('ollama', 'Ollama', 'Runs open models locally with an OpenAI-compatible endpoint. Good for privacy, offline work, and zero marginal cost; you trade quality and pay in VRAM.'),
      t('hugging-face', 'Hugging Face', 'Model and dataset hub plus transformers, inference endpoints, and Spaces. Where you go for open weights and a task-specific baseline.'),
      t('whisper', 'Whisper', 'Speech-to-text model with multilingual support, available hosted or self-run. Chunk long audio and expect to handle timestamps yourself.'),
      t('image-generation', 'Image Generation', 'Diffusion models that denoise from noise under a text embedding. Practical levers are the prompt, negative prompt, steps, guidance scale, seed, and for control, ControlNet or img2img.'),
    ]),
  ],
});
