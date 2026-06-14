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
