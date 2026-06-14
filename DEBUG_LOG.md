# Debugging Log

This log tracks the major hurdles and bugs solved during the V1 build phase.

## 1. WebGPU OOM (Out Of Memory) Crashes
**Issue**: Running models like `Qwen2.5-0.5B-Instruct` or `TinyLlama-1.1B` caused `ID3D12Device::CreateCommittedResource` crashes on Windows. The GPU simply ran out of memory trying to allocate buffers for the ~350MB+ models.
**Solution**: Downsized the model. We settled on `HuggingFaceTB/SmolLM2-360M-Instruct` (~220MB), which comfortably fits in VRAM and provides high-quality outputs. We kept `SmolLM2-135M-Instruct` (~80MB) as an aggressive CPU fallback.

## 2. Conversation Looping ("about about about")
**Issue**: Small models frequently got stuck in infinite token loops because the raw `chatHistory` array was not properly mapped to the model's expected ChatML tokens.
**Solution**: Manually constructed the prompt string using `<|im_start|>` and `<|im_end|>` tokens. Added a custom `hasRepetition` n-gram circuit breaker to stop generation instantly if loops are detected.

## 3. Duplicate Output (Prompt Echoing)
**Issue**: The bot was outputting the entire conversation history instead of just the assistant's reply.
**Solution**: Realized we were both streaming the new tokens *and* appending `output[0].generated_text` at the end (which includes the original prompt). Changed logic to strictly use the streamed `fullReply` text.

## 4. Persona Hallucinations (First-Person & Question Asking)
**Issue**: The bot kept pretending to *be* Vinayak (using "I", "my") or asking the user irrelevant questions (e.g., "What do you think of his work?").
**Solution**: 
- Replaced vague instructions with explicit negative constraints (`NEVER say "I"`, `NEVER ask the user any question`).
- Added few-shot examples into `chatHistory` strictly modeling the exact behavior we wanted.
- Dropped `temperature` to 0.4 and `max_new_tokens` to 100 to force deterministic, concise output.
