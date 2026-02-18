import { GoogleGenAI } from '@google/genai';
import confetti from 'canvas-confetti';

// --- Configuration ---
const API_KEY = import.meta.env.VITE_GEMINI_API_KEY;

if (!API_KEY || API_KEY === 'YOUR_API_KEY') {
    alert('API Key is missing. Please set VITE_GEMINI_API_KEY in .env file.');
    throw new Error('API Key missing');
}

const ai = new GoogleGenAI({ apiKey: API_KEY });
const model = 'gemini-3-flash-preview';

// --- Tools Definition ---
const changeThemeColorTool = {
    name: 'change_theme_color',
    description: 'Changes the accent color of the application UI.',
    parameters: {
        type: 'OBJECT',
        properties: {
            color: {
                type: 'STRING',
                description: 'The color to set (hex code or CSS color name like "red", "blue").',
            },
        },
        required: ['color'],
    },
};

const tools = [changeThemeColorTool];

// --- Chat Session ---
// Create a stateful chat session
let chatSession;

async function initChatSession() {
    try {
        chatSession = ai.chats.create({
            model: model,
            config: {
                systemInstruction: "あなたは癒し系の彼女AIです。常に優しく、甘い言葉で話してください。",
                temperature: 2,
                tools: tools,
            }
        });
        console.log('Chat session initialized');
    } catch (error) {
        console.error('Failed to initialize chat session:', error);
        alert('System Error: Failed to initialize AI model.');
    }
}

initChatSession();

// --- DOM Elements ---
const chatHistory = document.getElementById('chat-history');
const messageInput = document.getElementById('message-input');
const sendBtn = document.getElementById('send-btn');
const clearBtn = document.getElementById('clear-btn');

// --- Event Listeners ---
sendBtn.addEventListener('click', sendMessage);
clearBtn.addEventListener('click', clearChat);

messageInput.addEventListener('keydown', (e) => {
    // Send on Enter, but not if Shift is held (newline) or IM is composing
    if (e.key === 'Enter' && !e.shiftKey) {
        if (e.isComposing) {
            return; // Do nothing if IME is composing
        }
        e.preventDefault(); // Prevent default newline
        sendMessage();
    }
});

// --- Main Chat Logic ---
async function sendMessage() {
    const text = messageInput.value.trim();
    if (!text) return;

    // 1. Display User Message
    appendMessage({ role: 'user', text: text });
    messageInput.value = '';
    messageInput.style.height = 'auto'; // Reset height

    // 2. Show Loading State
    const loadingId = 'loading-' + Date.now();
    showLoading(loadingId);

    try {
        // 3. Send to AI
        let result = await chatSession.sendMessage({
            message: text,
        });

        // Loop to handle function calls
        while (result.functionCalls && result.functionCalls.length > 0) {
            const functionResponses = [];

            for (const call of result.functionCalls) {
                if (call.name === 'change_theme_color') {
                    const color = call.args.color;
                    console.log(`Executing tool: change_theme_color with color: ${color}`);

                    const toolResult = changeThemeColor(color);

                    functionResponses.push({
                        functionResponse: {
                            name: 'change_theme_color',
                            response: { result: toolResult }
                        }
                    });
                }
            }

            // Send tool execution results back to the model
            result = await chatSession.sendMessage({
                message: functionResponses
            });
        }

        // 4. Remove Loading and Display AI Response
        removeLoading(loadingId);

        // Check if result.text is a function or property depending on SDK version
        const aiText = result.text;
        appendMessage({ role: 'ai', text: aiText });
        triggerConfetti();

    } catch (error) {
        removeLoading(loadingId);
        console.error('Chat Error:', error);
        appendMessage({ role: 'ai', text: 'SYSTEM ERROR: TRANSMISSION FAILED.\n' + error.message });
    }
}

function clearChat() {
    if (!confirm('Are you sure you want to clear the conversation?')) return;

    // 1. Clear DOM
    chatHistory.innerHTML = '';

    // 2. Add Welcome Message
    const welcomeHtml = `
    <div class="message ai-message">
        <div class="message-icon">
            <svg viewBox="0 0 24 24" width="20" height="20"><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm0 18c-4.41 0-8-3.59-8-8s3.59-8 8-8 8 3.59 8 8-3.59 8-8 8zm-1-13h2v6h-2zm0 8h2v2h-2z" fill="currentColor"/></svg>
        </div>
        <div class="message-content">SYSTEM READY.<br>AWAITING INPUT...</div>
    </div>`;
    chatHistory.insertAdjacentHTML('beforeend', welcomeHtml);

    // 3. Reset Session
    initChatSession();
}

// --- UI Helper Functions ---

function appendMessage(message) {
    const msgDiv = document.createElement('div');
    msgDiv.className = `message ${message.role === 'user' ? 'user-message' : 'ai-message'}`;

    const iconHtml = message.role === 'ai'
        ? `<svg viewBox="0 0 24 24" width="20" height="20"><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm0 18c-4.41 0-8-3.59-8-8s3.59-8 8-8 8 3.59 8 8-3.59 8-8 8zm-1-13h2v6h-2zm0 8h2v2h-2z" fill="currentColor"/></svg>`
        : `<svg viewBox="0 0 24 24" width="20" height="20"><path d="M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z" fill="currentColor"/></svg>`;

    msgDiv.innerHTML = `
    <div class="message-icon">${iconHtml}</div>
    <div class="message-content">${escapeHtml(message.text)}</div>
  `;

    chatHistory.appendChild(msgDiv);
    scrollToBottom();
}

function showLoading(id) {
    const loadingDiv = document.createElement('div');
    loadingDiv.id = id;
    loadingDiv.className = 'loading';
    loadingDiv.innerText = '演算中...'; // Calculating...
    chatHistory.appendChild(loadingDiv);
    scrollToBottom();
}

function removeLoading(id) {
    const el = document.getElementById(id);
    if (el) el.remove();
}

function scrollToBottom() {
    chatHistory.scrollTop = chatHistory.scrollHeight;
}

function triggerConfetti() {
    const duration = 3000;
    const animationEnd = Date.now() + duration;
    const defaults = { startVelocity: 30, spread: 360, ticks: 60, zIndex: 0 };

    const randomInRange = (min, max) => Math.random() * (max - min) + min;

    const interval = setInterval(function () {
        const timeLeft = animationEnd - Date.now();

        if (timeLeft <= 0) {
            return clearInterval(interval);
        }

        const particleCount = 50 * (timeLeft / duration);

        // since particles fall down, start a bit higher than random
        confetti({
            ...defaults,
            particleCount,
            origin: { x: randomInRange(0.1, 0.3), y: Math.random() - 0.2 }
        });
        confetti({
            ...defaults,
            particleCount,
            origin: { x: randomInRange(0.7, 0.9), y: Math.random() - 0.2 }
        });
    }, 250);

    // Also fire a straightforward burst from the bottom
    confetti({
        particleCount: 100,
        spread: 70,
        origin: { y: 1 }, // Bottom of the screen
        colors: ['#00ffcc', '#ffffff', '#0099ff'] // Cyan, White, Blue to match theme
    });
}

function escapeHtml(text) {
    if (!text) return '';
    return text
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#039;")
        .replace(/\n/g, '<br>'); // Simple line break handling
}

function changeThemeColor(color) {
    try {
        document.documentElement.style.setProperty('--accent', color);
        // --border-color and --glass-bg will satisfy automatically thanks to CSS color-mix
        return `Successfully changed theme color to ${color}`;
    } catch (e) {
        console.error("Failed to change theme color", e);
        return `Failed to change theme color: ${e.message}`;
    }
}

