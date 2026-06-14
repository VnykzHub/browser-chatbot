# Development Log

## Version 1.0 Milestone
**Goal**: Build a functional browser-based LLM portfolio bot.
- Set up Vanilla JS, HTML, and CSS structure.
- Integrated `Transformers.js` v3 for local inference.
- Experimented with models ranging from 135M to 1.1B parameters.
- Finalized on `SmolLM2-360M-Instruct` as the optimal balance between reasoning capabilities and WebGPU memory constraints.
- Engineered a strict system prompt and injected few-shot examples to enforce a specific 1-2 sentence, third-person pitching persona.

## Future Ideas / V2 Roadmap
- [ ] **Streaming UI Enhancements**: Add markdown parsing (marked.js) during the text streaming process so lists format beautifully in real-time.
- [ ] **Dynamic Context**: Read the DOM to see which section of the portfolio the user is currently viewing, and inject that context into the prompt.
- [ ] **Voice Interface**: Add Web Speech API integration to allow visitors to actually *talk* to the bot and have it read responses out loud.
- [ ] **PWA Capabilities**: Add a Service Worker to cache the UI assets so the portfolio loads instantly offline (model is already cached by browser).
- [ ] **Expand Knowledge Base**: Use a tiny local vector store (RAG) to allow the bot to answer hyper-specific questions from a massive JSON file of Vinayak's life.

## Branch: `model-experimentation`
### Phase 2.1: Bigger ONNX Models
**Goal**: Test if `HuggingFaceTB/SmolLM2-1.7B-Instruct` (ONNX `q4f16`) can run within WebGPU memory limits via Transformers.js.
**Outcome**: **FAILED (OOM Crash)**. Loading the 1.7B model caused an immediate WebGPU context loss and browser crash (`A listener indicated an asynchronous response... message channel closed`). This confirms ONNX 1.7B is far too large for standard client-side VRAM constraints.
**Next Step**: Proceed to Phase 2.2 — Strip out Transformers.js and integrate `@mlc-ai/web-llm` to load highly compressed MLC/GGUF formats.

### Phase 2.2: WebLLM Integration
**Goal**: Swap Transformers.js for `@mlc-ai/web-llm` and load `Llama-3.2-1B-Instruct-q4f16_1-MLC`.
**Outcome**: **SUCCESS!** WebLLM successfully compiled the 1B parameter model into WebGPU (~700MB payload). It responds incredibly well, seamlessly integrating with the OpenAI Chat API structure. 
**Bug Fix**: Fixed an issue where the chat bubbles broke layout during the engine refactor by correctly re-aligning JS DOM creation with the `index.css` classes (`.bot`, `.user`, `.sender`, `.content`).

### Phase 2.3: Dynamic Model Benchmarking
**Goal**: Allow seamless, in-browser testing of various GGUF/MLC models to find the ultimate winner.
**Outcome**: **SUCCESS**. Implemented a UI dropdown containing 5 competitive models (Llama 3.2 1B, SmolLM2 360M, TinyLlama 1.1B, Qwen2 0.5B, Gemma 2B). Integrated dynamic reloading logic to trigger `engine.unload()`, clear the chat history DOM, and swap models on the fly.

### Phase 2.4: Fully Automated Programmatic Benchmarking
**Goal**: Create a headless, automated testing suite to sequentially load models, run 15 prompts, score the outputs, and export a JSON report.
**Outcome**: **SUCCESS**. Built `test.html` which acts as an isolated benchmarking lab. It cycles through the models, handles timeouts and crashes gracefully, auto-scores responses based on persona rules (no questions, no first-person), and generates a downloadable JSON report with tokens/sec metrics.
