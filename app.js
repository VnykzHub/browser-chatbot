import { CreateMLCEngine } from "https://esm.run/@mlc-ai/web-llm";

const chatBox = document.getElementById('chat-box');
const chatForm = document.getElementById('chat-form');
const userInput = document.getElementById('user-input');
const sendBtn = document.getElementById('send-btn');
const loadingOverlay = document.getElementById('loading-overlay');
const progressBar = document.getElementById('progress-bar');
const loadingText = document.getElementById('loading-text');
const statusBadge = document.getElementById('status-badge');
const statusText = document.getElementById('status-text');
const modelSelector = document.getElementById('model-selector');

let engine;

// The strict persona rules remain unchanged
const baseHistory = [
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

let chatHistory = JSON.parse(JSON.stringify(baseHistory));

const initialGreeting = "Hi there! 👋 I'm PortfolioBot, an AI running entirely inside your browser using WebGPU. I'm here to tell you why you should hire my creator, Vinayak Mathur. What would you like to know about his skills or projects?";

function formatResponse(text) {
    return text.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
               .replace(/\n/g, '<br>');
}

function appendMessage(role, content) {
    const messageDiv = document.createElement('div');
    const cssRole = role === 'assistant' ? 'bot' : 'user';
    messageDiv.classList.add('message', cssRole);
    
    messageDiv.innerHTML = `
        <div class="sender">${role === 'assistant' ? 'PortfolioBot' : 'You'}</div>
        <div class="content">${formatResponse(content)}</div>
    `;

    chatBox.appendChild(messageDiv);
    chatBox.scrollTop = chatBox.scrollHeight;
    return messageDiv.querySelector('.content');
}

function hasRepetition(text) {
    const words = text.toLowerCase().split(/\s+/).filter(w => w.length > 1);
    if (words.length < 6) return false;
    
    const last3 = words.slice(-3).join(" ");
    const prev3 = words.slice(-6, -3).join(" ");
    if (last3 === prev3) return true;
    
    return false;
}

async function initAI(modelId) {
    try {
        // Reset UI for loading
        loadingOverlay.style.display = 'flex';
        setTimeout(() => loadingOverlay.style.opacity = '1', 10);
        statusBadge.classList.remove('ready');
        statusText.innerText = "Initializing Engine...";
        userInput.disabled = true;
        sendBtn.disabled = true;

        const initProgressCallback = (progress) => {
            console.log(progress);
            if (progress.progress !== undefined) {
                progressBar.style.width = `${Math.round(progress.progress * 100)}%`;
                loadingText.innerHTML = `${progress.text}<br><small>(Running locally in your browser!)</small>`;
            } else {
                loadingText.innerText = progress.text;
            }
        };

        engine = await CreateMLCEngine(modelId, { initProgressCallback });

        loadingOverlay.style.opacity = '0';
        setTimeout(() => loadingOverlay.style.display = 'none', 500);
        
        // Reset Chat UI and History
        chatBox.innerHTML = '';
        chatHistory = JSON.parse(JSON.stringify(baseHistory));

        userInput.disabled = false;
        sendBtn.disabled = false;
        userInput.focus();

        statusBadge.classList.add('ready');
        statusText.innerText = "AI Ready";

        appendMessage('assistant', initialGreeting);

    } catch (error) {
        console.error("WebLLM failed to initialize:", error);
        loadingText.innerHTML = "Error initializing WebGPU/WebLLM. Check console.";
    }
}

chatForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const text = userInput.value.trim();
    if (!text || !engine) return;

    appendMessage('user', text);
    chatHistory.push({ role: "user", content: text });
    
    userInput.value = '';
    userInput.disabled = true;
    sendBtn.disabled = true;

    const botTextSpan = appendMessage('assistant', '<i class="fas fa-circle-notch fa-spin"></i> Thinking...');
    
    statusBadge.classList.remove('ready');
    statusText.innerText = "Generating...";

    try {
        botTextSpan.innerHTML = "";
        
        const reply = await engine.chat.completions.create({
            messages: chatHistory,
            temperature: 0.4,
            max_tokens: 100,
            top_p: 0.85,
            frequency_penalty: 1.1, // WebLLM uses frequency/presence instead of repetition_penalty
            stream: true,
        });

        let fullReply = "";

        for await (const chunk of reply) {
            const token = chunk.choices[0]?.delta?.content || "";
            fullReply += token;
            
            botTextSpan.innerHTML = formatResponse(fullReply);
            chatBox.scrollTop = chatBox.scrollHeight;

            if (hasRepetition(fullReply)) {
                console.warn("Repetition detected. Stopping generation early.");
                fullReply += " …";
                break;
            }
        }

        if (!fullReply) fullReply = "Vinayak Mathur could fix this silence – hire him! 😄";

        botTextSpan.innerHTML = formatResponse(fullReply);
        chatHistory.push({ role: "assistant", content: fullReply });

    } catch (err) {
        console.error("Generation error:", err);
        botTextSpan.innerHTML = "<em>⚠️ AI glitch – but Vinayak Mathur would debug this instantly. Hire him!</em>";
    }

    statusBadge.classList.add('ready');
    statusText.innerText = "AI Ready";
    userInput.disabled = false;
    sendBtn.disabled = false;
    userInput.focus();
});

modelSelector.addEventListener('change', (e) => {
    if (engine) {
        // Attempt to free GPU memory before loading the new one
        engine.unload();
    }
    initAI(e.target.value);
});

initAI(modelSelector.value);
