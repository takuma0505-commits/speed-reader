/**
 * Speed Reader Application Logic
 */

document.addEventListener('DOMContentLoaded', () => {
    // --- Elements ---
    const uploadZone = document.querySelector('.icon-upload');
    const fileInput = document.getElementById('file-input');
    const directTextInput = document.getElementById('direct-text-input');
    const btnStartText = document.getElementById('btn-start-text');
    const readerInterface = document.getElementById('reader-interface');
    const inputSection = document.getElementById('upload-zone');

    const textDisplay = document.getElementById('text-display');
    const statusText = document.getElementById('status-text');
    const speedSlider = document.getElementById('speed-slider');
    const speedValue = document.getElementById('speed-value');
    const btnPlayPause = document.getElementById('btn-play-pause');
    const btnStop = document.getElementById('btn-stop');
    const btnRestart = document.getElementById('btn-restart');
    const progressBar = document.getElementById('progress-bar');
    const playIcon = '<i class="fa-solid fa-play"></i>';
    const pauseIcon = '<i class="fa-solid fa-pause"></i>';

    // --- State ---
    let fullText = "";
    let sentences = [];
    let currentSentenceIndex = 0;
    let isPlaying = false;
    let isPaused = false;
    let isControlsEnabled = false;
    let playbackRate = 2.0; // range: 2.0 - 5.0
    let synthesis = window.speechSynthesis;
    let currentUtterance = null;

    // --- Initialization ---

    // Check Web Speech API support
    if (!('speechSynthesis' in window)) {
        alert("お使いのブラウザは音声読み上げに対応していません。");
        return;
    }

    // Load available voices (fix for Chrome needing a callback)
    let voices = [];
    const loadVoices = () => {
        voices = synthesis.getVoices();
    };
    loadVoices();
    if (speechSynthesis.onvoiceschanged !== undefined) {
        speechSynthesis.onvoiceschanged = loadVoices;
    }

    // iOS Safari workaround: speechSynthesis stops after ~15s without interaction.
    // Keep it alive by periodically resuming if paused unexpectedly.
    let keepAliveTimer = null;
    function startKeepAlive() {
        stopKeepAlive();
        keepAliveTimer = setInterval(() => {
            if (synthesis.speaking && !synthesis.paused) {
                // Still speaking normally, no action needed
            } else if (synthesis.paused) {
                // iOS sometimes auto-pauses; resume if we intend to be playing
                if (isPlaying && !isPaused) {
                    synthesis.resume();
                }
            }
        }, 5000);
    }
    function stopKeepAlive() {
        if (keepAliveTimer) {
            clearInterval(keepAliveTimer);
            keepAliveTimer = null;
        }
    }

    // --- Event Listeners ---

    // File Upload (Click)
    uploadZone.addEventListener('click', () => fileInput.click());

    // File Upload (Drag & Drop)
    uploadZone.addEventListener('dragover', (e) => {
        e.preventDefault();
        uploadZone.classList.add('dragover');
    });

    uploadZone.addEventListener('dragleave', () => {
        uploadZone.classList.remove('dragover');
    });

    uploadZone.addEventListener('drop', (e) => {
        e.preventDefault();
        uploadZone.classList.remove('dragover');
        if (e.dataTransfer.files.length) {
            handleFile(e.dataTransfer.files[0]);
        }
    });

    fileInput.addEventListener('change', (e) => {
        if (e.target.files.length) {
            handleFile(e.target.files[0]);
        }
    });

    // Direct Text Input
    btnStartText.addEventListener('click', () => {
        const text = directTextInput.value;
        if (text.trim().length === 0) {
            alert("テキストを入力してください。");
            return;
        }
        processText(text);
        switchToReaderMode();
    });

    // Controls
    speedSlider.addEventListener('input', (e) => {
        playbackRate = parseFloat(e.target.value);
        speedValue.textContent = playbackRate.toFixed(1);

        if (isPlaying && !isPaused) {
            cancelSpeech();
            speakSentence(currentSentenceIndex);
        }
    });

    btnPlayPause.addEventListener('click', togglePlay);
    btnStop.addEventListener('click', stopPlayback);
    btnRestart.addEventListener('click', restartPlayback);

    // --- Functions ---

    function handleFile(file) {
        const reader = new FileReader();
        reader.onload = (e) => {
            const buffer = e.target.result;
            let text = "";

            try {
                const decoder = new TextDecoder('utf-8', { fatal: true });
                text = decoder.decode(buffer);
            } catch (err) {
                console.log("UTF-8 decoding failed, trying Shift_JIS");
                try {
                    const decoder = new TextDecoder('shift_jis');
                    text = decoder.decode(buffer);
                } catch (err2) {
                    alert("ファイルを読み込めませんでした。テキストを直接貼り付けてください。");
                    return;
                }
            }

            fullText = text;
            processText(fullText);
            switchToReaderMode();
        };
        reader.readAsArrayBuffer(file);
    }

    function processText(text) {
        const normalizedText = text.replace(/\r\n/g, '\n');

        let tempText = normalizedText;

        // Japanese punctuation
        tempText = tempText.replace(/([。！？])/g, '$1\u2400');
        // English punctuation
        tempText = tempText.replace(/([.?!])\s/g, '$1\u2400 ');
        tempText = tempText.replace(/\n/g, '\n\u2400');

        sentences = tempText.split('\u2400').filter(s => s.trim().length > 0);

        renderText();
    }

    function renderText() {
        textDisplay.innerHTML = '';
        sentences.forEach((sentence, index) => {
            const span = document.createElement('span');
            span.textContent = sentence;
            span.dataset.index = index;
            span.classList.add('sentence-span');

            span.addEventListener('click', () => {
                if (isPlaying) {
                    cancelSpeech();
                    currentSentenceIndex = index;
                    speakSentence(index);
                } else {
                    currentSentenceIndex = index;
                    highlightSentence(index);
                }
            });

            textDisplay.appendChild(span);
        });
        currentSentenceIndex = 0;
        highlightSentence(0);
        statusText.textContent = "READY TO READ";
    }

    function switchToReaderMode() {
        const inputSec = document.querySelector('.input-section');
        if (inputSec) {
            inputSec.style.display = 'none';
        }
        readerInterface.classList.remove('hidden');

        isControlsEnabled = false;
        setTimeout(() => {
            isControlsEnabled = true;
        }, 500);
    }

    function highlightSentence(index) {
        const prev = document.querySelector('.highlight');
        if (prev) prev.classList.remove('highlight');

        const spans = document.querySelectorAll('.sentence-span');
        if (index < spans.length) {
            const target = spans[index];
            target.classList.add('highlight');
            target.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }
    }

    function togglePlay() {
        if (isPlaying && !isPaused) {
            pausePlayback();
        } else if (isPlaying && isPaused) {
            resumePlayback();
        } else {
            startPlayback();
        }
    }

    function startPlayback() {
        if (!isControlsEnabled) return;
        if (sentences.length === 0) return;

        isPlaying = true;
        isPaused = false;
        btnPlayPause.innerHTML = pauseIcon;
        statusText.textContent = `READING AT ${playbackRate}x`;
        speakSentence(currentSentenceIndex);
        startKeepAlive();
    }

    function pausePlayback() {
        // iOS Safari does not support pause() reliably.
        // Cancel and remember the current index instead.
        cancelSpeech();
        isPaused = true;
        btnPlayPause.innerHTML = playIcon;
        statusText.textContent = "PAUSED";
        stopKeepAlive();
    }

    function resumePlayback() {
        isPaused = false;
        btnPlayPause.innerHTML = pauseIcon;
        statusText.textContent = `READING AT ${playbackRate}x`;
        speakSentence(currentSentenceIndex);
        startKeepAlive();
    }

    function stopPlayback() {
        cancelSpeech();
        isPlaying = false;
        isPaused = false;
        currentSentenceIndex = 0;
        highlightSentence(0);
        btnPlayPause.innerHTML = playIcon;
        statusText.textContent = "STOPPED";
        progressBar.style.width = '0%';
        stopKeepAlive();
    }

    function restartPlayback() {
        cancelSpeech();
        currentSentenceIndex = 0;
        startPlayback();
    }

    function cancelSpeech() {
        synthesis.cancel();
    }

    function selectVoice() {
        // Prefer Japanese voice; fall back to any available voice with lang set
        const jaVoice = voices.find(v => v.lang.startsWith('ja'));
        return jaVoice || null;
    }

    function speakSentence(index) {
        if (index >= sentences.length) {
            stopPlayback();
            statusText.textContent = "COMPLETED";
            return;
        }

        currentSentenceIndex = index;
        highlightSentence(index);
        updateProgress();

        const text = sentences[index];
        const utterance = new SpeechSynthesisUtterance(text);
        utterance.rate = playbackRate;

        // Always set lang so mobile browsers pick the correct voice engine
        utterance.lang = 'ja-JP';
        const voice = selectVoice();
        if (voice) {
            utterance.voice = voice;
        }

        utterance.onend = () => {
            if (isPlaying && !isPaused) {
                speakSentence(index + 1);
            }
        };

        utterance.onerror = (e) => {
            console.error('Speech synthesis error:', e);
            if (e.error !== 'interrupted' && e.error !== 'canceled') {
                statusText.textContent = "ERROR";
                stopKeepAlive();
            }
        };

        currentUtterance = utterance;
        synthesis.speak(utterance);
    }

    function updateProgress() {
        const progress = ((currentSentenceIndex + 1) / sentences.length) * 100;
        progressBar.style.width = `${progress}%`;
    }
});
