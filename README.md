# PortfolioBot

A fully client-side, browser-based AI assistant built to pitch Vinayak Mathur's skills and experience as a Full-Stack & AI Engineer. 

PortfolioBot runs entirely in the user's browser using **WebGPU** and **Transformers.js**, meaning no backend servers, no cloud costs, and complete privacy.

## Features
- 🚀 **100% Client-Side Inference**: Uses `HuggingFaceTB/SmolLM2-360M-Instruct` running via WebGPU.
- 🔒 **Privacy-First**: No data is sent to external servers.
- ⚡ **Hardware Accelerated**: Leverages the user's GPU for real-time text streaming.
- 🎯 **Highly Tuned Persona**: Rigorously prompt-engineered to only speak in the third person, ban questions, and exclusively highlight Vinayak's technical achievements.

## Tech Stack
- Vanilla HTML/CSS/JavaScript
- [Transformers.js](https://huggingface.co/docs/transformers.js) v3
- WebGPU

## Setup & Running Locally
Since it uses ES modules and fetches WebAssembly/ONNX models, it must be served over HTTP.

1. Clone the repository.
2. Serve the directory using any local web server:
   ```bash
   python -m http.server 8000
   ```
3. Open `http://localhost:8000` in a WebGPU-compatible browser (e.g., Chrome/Edge).

## V1 Status
Version 1 achieves a stable, hallucination-free AI assistant. Memory issues and model looping have been resolved through strict parameter tuning and few-shot conditioning.
