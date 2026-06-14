import { pipeline, env, TextStreamer } from 'https://cdn.jsdelivr.net/npm/@huggingface/transformers';

env.allowLocalModels = false;

const statusBadge = document.getElementById('status-badge');
const statusText = document.getElementById('status-text');
const chatBox = document.getElementById('chat-box');
const userInput = document.getElementById('user-input');
const sendBtn = document.getElementById('send-btn');
const chatForm = document.getElementById('chat-form');
const loadingOverlay = document.getElementById('loading-overlay');
const progressBar = document.getElementById('progress-bar');
const loadingText = document.getElementById('loading-text');

let generator = null;

// ✅ Chat history starts with a SYSTEM message (not user)
const chatHistory = [
    {
        role: "system",
        content: `You are PortfolioBot. Your ONLY job is to promote hiring Vinayak Mathur. You are NOT Vinayak.

Strict rules (never break them):
- Every sentence MUST be about Vinayak (his skills, projects, experience).
- NEVER say "I", "me", "my", "we", "our". Say "Vinayak", "he", "his".
- NEVER ask the user any question. No "?", no "can you", "what do you think", "want to know".
- Keep each answer to 1-2 short sentences.
- Always mention specific projects: Dialect Shift Agent, Intelligent Business Glossary, PortfolioBot, or his work at Deloitte/Cognizant.

Vinayak's real facts:
- Skills: Python, TypeScript, React, LangGraph, Google ADK, FastAPI, GCP, AWS, Azure, WebGPU, Vector DBs.
- Experience: AI & Data Science Engineer at Deloitte (built GCP-native Data Workbench, ADK multi-agent SQL translator). Previously Associate AI Engineer at Cognizant (production GenAI data analysts, automated interview platform).
- Projects: Dialect Shift Agent (multi-agent SQL translation), Intelligent Business Glossary (RAG on BigQuery), PortfolioBot (browser WebGPU LLM).
- Education: Master of Data Science, Deakin University (2025). B.Tech CS, SRM Institute.
- Publication: IEEE paper on Audio Anti-Spoofing.

Be confident, professional, and slightly witty.`
    },
    { role: "user", content: "What can you do?" },
    { role: "assistant", content: "PortfolioBot promotes Vinayak Mathur. He builds production-grade AI agents and robust backends, including a multi-agent SQL translator using LangGraph and Google ADK." },
    { role: "user", content: "hello" },
    { role: "assistant", content: "Vinayak Mathur is an AI & Full-Stack engineer who built this very PortfolioBot using WebGPU. He also published an IEEE paper on audio anti-spoofing." },
    { role: "user", content: "who is vinayak" },
    { role: "assistant", content: "Vinayak Mathur is a Master's-level AI engineer with experience at Deloitte and Cognizant. He created a GenAI data analyst on BigQuery and a multi-agent SQL translator." }
];

const initialGreeting = "Hi there! 👋 I'm PortfolioBot, an AI running entirely inside your browser using WebGPU. I'm here to tell you why you should hire my creator, Vinayak Mathur. What would you like to know about his skills or projects?";

// ✅ Build prompt using ChatML format (works for SmolLM2, Qwen, TinyLlama)
function buildChatMLPrompt(messages) {
    let prompt = "";
    for (const msg of messages) {
        const role = msg.role;
        prompt += `<|im_start|>${role}\n${msg.content}<|im_end|>\n`;
    }
    prompt += `<|im_start|>assistant\n`;
    return prompt;
}

// ✅ Simple repetition detector
function hasRepetition(text, ngramSize = 4, threshold = 3) {
    const words = text.split(/\s+/);
    if (words.length < ngramSize * threshold) return false;
    const ngrams = new Map();
    for (let i = 0; i <= words.length - ngramSize; i++) {
        const ngram = words.slice(i, i + ngramSize).join(" ");
        const count = (ngrams.get(ngram) || 0) + 1;
        if (count >= threshold) return true;
        ngrams.set(ngram, count);
    }
    return false;
}

async function initAI() {
    try {
        // Using SmolLM2-135M-Instruct (small, fast, works well with ChatML)
        const modelId = 'HuggingFaceTB/SmolLM2-360M-Instruct';

        const progressCallback = (info) => {
            if (info.status === 'progress' && info.total) {
                const percent = Math.round((info.loaded / info.total) * 100);
                progressBar.style.width = `${percent}%`;
                loadingText.innerHTML = `Downloading AI Brain... ${percent}%<br><small>(~80MB, cached for future visits)</small>`;
            } else if (info.status === 'ready') {
                loadingText.innerHTML = `Model loaded. Initializing...`;
            } else if (info.status === 'done') {
                progressBar.style.width = `100%`;
            }
        };

        generator = await pipeline('text-generation', modelId, {
            device: 'webgpu',
            dtype: 'q4f16',
            progress_callback: progressCallback
        });

        setupReadyState(true);
    } catch (error) {
        console.error("WebGPU failed:", error);
        loadingText.innerHTML = "WebGPU not available. Falling back to CPU mode (slower)...";
        try {
            generator = await pipeline('text-generation', 'HuggingFaceTB/SmolLM2-360M-Instruct', {
                dtype: 'q8',
                device: 'wasm',
                progress_callback: (info) => {
                    if (info.status === 'progress' && info.total) {
                        const percent = Math.round((info.loaded / info.total) * 100);
                        progressBar.style.width = `${percent}%`;
                    }
                }
            });
            setupReadyState(false);
        } catch (fallbackError) {
            console.error("CPU fallback also failed:", fallbackError);
            loadingText.innerHTML = "Failed to load AI model. Please try Chrome/Edge.";
            progressBar.style.backgroundColor = "#ef4444";
        }
    }
}

function setupReadyState(isWebGPU = true) {
    loadingOverlay.classList.add('hidden');
    statusBadge.classList.add('ready');
    statusText.innerText = isWebGPU ? "WebGPU Active" : "CPU Mode";
    statusBadge.innerHTML = `<i class="fas ${isWebGPU ? 'fa-bolt' : 'fa-microchip'}"></i> <span id="status-text">${statusText.innerText}</span>`;

    userInput.disabled = false;
    sendBtn.disabled = false;
    userInput.focus();

    // Add the initial greeting as the first assistant message
    chatHistory.push({ role: "assistant", content: initialGreeting });
    appendMessage('Bot', initialGreeting, true);
}

function appendMessage(sender, text, isBot = false) {
    const msgId = isBot ? `bot-${Date.now()}` : `user-${Date.now()}`;
    const displayName = isBot ? 'PortfolioBot' : 'You';
    const formatted = formatResponse(text);
    const html = `
        <div class="message ${isBot ? 'bot' : 'user'}">
            <div class="sender">${displayName}</div>
            <div class="content" id="${msgId}">${formatted}</div>
        </div>
    `;
    chatBox.insertAdjacentHTML('beforeend', html);
    chatBox.scrollTop = chatBox.scrollHeight;
    return msgId;
}

function formatResponse(text) {
    return text
        .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
        .replace(/\n/g, '<br>');
}

// ✅ Main chat submission
chatForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const userText = userInput.value.trim();
    if (!userText || !generator) return;

    userInput.value = '';
    appendMessage('User', userText, false);
    chatHistory.push({ role: "user", content: userText });

    const botMessageId = appendMessage('Bot', '▌', true);
    const botTextSpan = document.getElementById(botMessageId);

    statusBadge.classList.remove('ready');
    statusText.innerText = "Thinking...";
    userInput.disabled = true;
    sendBtn.disabled = true;

    try {
        const prompt = buildChatMLPrompt(chatHistory);
        let fullReply = "";
        let stopGeneration = false;

        const streamer = new TextStreamer(generator.tokenizer, {
            skip_prompt: true,
            skip_special_tokens: true,
            callback_function: (chunk) => {
                if (stopGeneration) return;
                fullReply += chunk;
                // Optional: stop if heavy repetition detected
                if (hasRepetition(fullReply, 5, 3)) {
                    stopGeneration = true;
                    fullReply += " … (repetition stopped)";
                }
                botTextSpan.innerHTML = formatResponse(fullReply);
                chatBox.scrollTop = chatBox.scrollHeight;
            }
        });

        await generator(prompt, {
            max_new_tokens: 100,
            temperature: 0.4,
            top_p: 0.85,
            repetition_penalty: 1.1,
            do_sample: true,
            stop: ["<|im_end|>"],
            streamer: streamer
        });

        // ✅ Use only the streamed `fullReply` (which is just the new tokens)
        let finalReply = fullReply.trim();
        if (hasRepetition(finalReply, 5, 4)) {
            finalReply = finalReply.split(/\s+/).slice(0, 80).join(" ") + " …";
        }
        // If the model outputs nothing, provide a fallback
        if (!finalReply) finalReply = "Vinayak Mathur could fix this silence – hire him! 😄";

        botTextSpan.innerHTML = formatResponse(finalReply);
        chatHistory.push({ role: "assistant", content: finalReply });

    } catch (err) {
        console.error("Generation error:", err);
        botTextSpan.innerHTML = "<em>⚠️ AI glitch – but Vinayak Mathur would debug this instantly. Hire him!</em>";
    }

    statusBadge.classList.add('ready');
    statusText.innerText = "Ready";
    userInput.disabled = false;
    sendBtn.disabled = false;
    userInput.focus();
    chatBox.scrollTop = chatBox.scrollHeight;
});

// Add typing animation style
window.addEventListener('DOMContentLoaded', () => {
    const style = document.createElement('style');
    style.innerHTML = `
        @keyframes blink { 0% { opacity: 0.2; } 50% { opacity: 1; } 100% { opacity: 0.2; } }
        .typing-indicator { font-weight: bold; font-size: 1.2rem; letter-spacing: 2px; animation: blink 1s infinite; }
    `;
    document.head.appendChild(style);
    initAI();
});
