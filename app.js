document.addEventListener('DOMContentLoaded', () => {
    // DOM Elements
    const themeToggleBtn = document.getElementById('themeToggleBtn');
    const textInput = document.getElementById('textInput');
    const clearTextBtn = document.getElementById('clearTextBtn');
    const liveWordCount = document.getElementById('liveWordCount');
    const liveCharCount = document.getElementById('liveCharCount');
    const ignoreStopWordsToggle = document.getElementById('ignoreStopWordsToggle');
    const caseSensitiveToggle = document.getElementById('caseSensitiveToggle');
    const analyzeBtn = document.getElementById('analyzeBtn');

    // Container Elements
    const appContainer = document.getElementById('appContainer');

    // Metrics Elements
    const metricTotalWords = document.getElementById('metricTotalWords');
    const metricUniqueWords = document.getElementById('metricUniqueWords');
    const metricAvgLen = document.getElementById('metricAvgLen');
    const metricReadingTime = document.getElementById('metricReadingTime');

    // Details Elements
    const detailSentences = document.getElementById('detailSentences');
    const detailCharsSpaces = document.getElementById('detailCharsSpaces');
    const detailCharsNoSpaces = document.getElementById('detailCharsNoSpaces');
    const detailLongestWord = document.getElementById('detailLongestWord');
    const detailShortestWord = document.getElementById('detailShortestWord');

    // Tabs
    const tabWordFreq = document.getElementById('tabWordFreq');
    const tabCharFreq = document.getElementById('tabCharFreq');
    const tabTextDetails = document.getElementById('tabTextDetails');
    const tabPanes = document.querySelectorAll('.tab-pane');
    const tabButtons = document.querySelectorAll('.tab-btn');

    // Search and Table Bodies
    const wordSearchInput = document.getElementById('wordSearchInput');
    const wordFreqBody = document.getElementById('wordFreqBody');
    const charFreqBody = document.getElementById('charFreqBody');

    // Global State for current analysis results
    let currentAnalysisData = null;
    let filteredWordFrequencies = [];

    // --- Theme Management ---
    const savedTheme = localStorage.getItem('theme') || 'dark';
    document.documentElement.setAttribute('data-theme', savedTheme);

    themeToggleBtn.addEventListener('click', () => {
        gameAudio.playClick(1.0);
        const currentTheme = document.documentElement.getAttribute('data-theme');
        const newTheme = currentTheme === 'dark' ? 'light' : 'dark';
        document.documentElement.setAttribute('data-theme', newTheme);
        localStorage.setItem('theme', newTheme);
    });

    // --- Live Local Counters & Word Limit Enforcement ---
    let wordLimit = parseInt(sessionStorage.getItem('concordance_word_limit')) || 250;
    const wordLimitText = document.getElementById('wordLimitText');
    if (wordLimitText) {
        wordLimitText.textContent = `/${wordLimit}`;
    }

    function updateLiveCounters() {
        const text = textInput.value;
        let words = text.trim().split(/\s+/).filter(w => w.length > 0);

        if (words.length > wordLimit) {
            // Truncate to exactly wordLimit words
            const truncatedText = text.split(/\s+/).slice(0, wordLimit).join(" ");
            textInput.value = truncatedText;
            words = truncatedText.trim().split(/\s+/).filter(w => w.length > 0);

            // Visual alert on trigger link
            const trigger = document.getElementById('playDinoTrigger');
            if (trigger) {
                trigger.style.color = '#ef4444';
                trigger.style.borderBottom = '1px dashed #ef4444';
                setTimeout(() => {
                    trigger.style.color = '';
                    trigger.style.borderBottom = '';
                }, 1000);
            }
        }

        liveCharCount.textContent = textInput.value.length;
        liveWordCount.textContent = words.length;
    }

    textInput.addEventListener('input', updateLiveCounters);

    // Clear Button
    clearTextBtn.addEventListener('click', () => {
        gameAudio.playClick(0.85);
        textInput.value = '';
        updateLiveCounters();
        resetDashboard();
        textInput.focus();
    });

    function resetDashboard() {
        currentAnalysisData = null;
        filteredWordFrequencies = [];

        // Reset metrics
        metricTotalWords.textContent = '0';
        metricUniqueWords.textContent = '0';
        metricAvgLen.innerHTML = '0<small>chars</small>';
        metricReadingTime.textContent = '0m';

        // Reset details
        detailSentences.textContent = '-';
        detailCharsSpaces.textContent = '-';
        detailCharsNoSpaces.textContent = '-';
        detailLongestWord.textContent = '-';
        detailShortestWord.textContent = '-';

        // Reset tables
        wordFreqBody.innerHTML = `
            <tr class="empty-state">
                <td colspan="3">Enter some text and click Analyze to view frequency statistics.</td>
            </tr>`;
        charFreqBody.innerHTML = `
            <tr class="empty-state">
                <td colspan="3">Enter some text and click Analyze to view character density.</td>
            </tr>`;

        wordSearchInput.value = '';
    }

    // --- Tab Switching ---
    tabButtons.forEach(btn => {
        btn.addEventListener('click', () => {
            gameAudio.playClick(1.15);
            tabButtons.forEach(b => b.classList.remove('active'));
            tabPanes.forEach(p => p.classList.remove('active'));

            btn.classList.add('active');

            if (btn === tabWordFreq) {
                document.getElementById('wordFreqContent').classList.add('active');
            } else if (btn === tabCharFreq) {
                document.getElementById('charFreqContent').classList.add('active');
            } else if (btn === tabTextDetails) {
                document.getElementById('textDetailsContent').classList.add('active');
            }
        });
    });

    // --- API Calls & Data Rendering ---
    async function performAnalysis() {
        gameAudio.playClick(1.1);
        const text = textInput.value;
        if (!text.trim()) {
            alert('Please enter some text to analyze.');
            return;
        }

        analyzeBtn.disabled = true;
        analyzeBtn.querySelector('span').textContent = 'Analyzing...';

        try {
            const response = await fetch('/api/analyze', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    text: text,
                    ignoreStopWords: ignoreStopWordsToggle.checked,
                    caseSensitive: caseSensitiveToggle.checked
                })
            });

            if (!response.ok) {
                throw new Error('Analysis request failed.');
            }

            const data = await response.json();
            currentAnalysisData = data;
            filteredWordFrequencies = data.wordFrequencies;

            // Render dashboard
            renderMetrics(data);
            renderWordTable(data.wordFrequencies);
            renderCharTable(data.charFrequencies);
            renderDetailedPane(data);

        } catch (error) {
            console.error('Error analyzing text:', error);
            alert('Oops! Something went wrong while communicating with the analysis server.');
        } finally {
            analyzeBtn.disabled = false;
            analyzeBtn.querySelector('span').textContent = 'Analyse Text';
        }
    }

    analyzeBtn.addEventListener('click', performAnalysis);

    // Support Ctrl+Enter for analysis
    textInput.addEventListener('keydown', (e) => {
        if (e.ctrlKey && e.key === 'Enter') {
            performAnalysis();
        }
    });

    function renderMetrics(data) {
        metricTotalWords.textContent = data.totalWords.toLocaleString();
        metricUniqueWords.textContent = data.uniqueWords.toLocaleString();
        metricAvgLen.innerHTML = `${data.avgWordLength}<small>chars</small>`;

        const timeVal = data.readingTimeMin;
        if (timeVal < 1) {
            metricReadingTime.textContent = '< 1m';
        } else {
            metricReadingTime.textContent = `${Math.round(timeVal)}m`;
        }
    }

    function renderWordTable(wordFreqs) {
        wordFreqBody.innerHTML = '';
        if (wordFreqs.length === 0) {
            wordFreqBody.innerHTML = `
                <tr class="empty-state">
                    <td colspan="3">No words matched the search criteria.</td>
                </tr>`;
            return;
        }

        wordFreqs.forEach(item => {
            const tr = document.createElement('tr');
            tr.innerHTML = `
                <td><strong>${escapeHtml(item.word)}</strong></td>
                <td>${item.count.toLocaleString()}</td>
                <td>
                    <div class="freq-cell-wrapper">
                        <div class="freq-bar-bg">
                            <div class="freq-bar-fill" style="width: ${item.percentage}%"></div>
                        </div>
                        <span class="freq-percent">${item.percentage}%</span>
                    </div>
                </td>
            `;
            wordFreqBody.appendChild(tr);
        });
    }

    function renderCharTable(charFreqs) {
        charFreqBody.innerHTML = '';
        if (charFreqs.length === 0) {
            charFreqBody.innerHTML = `
                <tr class="empty-state">
                    <td colspan="3">No character density information available.</td>
                </tr>`;
            return;
        }

        charFreqs.forEach(item => {
            const tr = document.createElement('tr');
            tr.innerHTML = `
                <td><strong>${escapeHtml(item.char.toUpperCase())}</strong></td>
                <td>${item.count.toLocaleString()}</td>
                <td>
                    <div class="freq-cell-wrapper">
                        <div class="freq-bar-bg">
                            <div class="freq-bar-fill" style="width: ${item.percentage}%"></div>
                        </div>
                        <span class="freq-percent">${item.percentage}%</span>
                    </div>
                </td>
            `;
            charFreqBody.appendChild(tr);
        });
    }

    function renderDetailedPane(data) {
        detailSentences.textContent = data.totalSentences.toLocaleString();
        detailCharsSpaces.textContent = data.totalCharsWithSpaces.toLocaleString();
        detailCharsNoSpaces.textContent = data.totalCharsNoSpaces.toLocaleString();
        detailLongestWord.textContent = data.longestWord || '-';
        detailShortestWord.textContent = data.shortestWord || '-';
    }

    // --- Search Filter Logic ---
    wordSearchInput.addEventListener('input', () => {
        if (!currentAnalysisData) return;

        const query = wordSearchInput.value.toLowerCase().trim();
        filteredWordFrequencies = currentAnalysisData.wordFrequencies.filter(item =>
            item.word.toLowerCase().includes(query)
        );
        renderWordTable(filteredWordFrequencies);
    });

    // --- Local File Upload & Drag-and-Drop ---
    const dropZone = document.getElementById('dropZone');
    const fileUploadInput = document.getElementById('fileUploadInput');

    // Trigger file input click using event delegation
    dropZone.addEventListener('click', (e) => {
        if (e.target && e.target.id === 'browseBtn') {
            fileUploadInput.click();
        }
    });

    // Handle file selection
    fileUploadInput.addEventListener('change', (e) => {
        const file = e.target.files[0];
        if (file) {
            readFileContent(file);
        }
    });

    // Drag and Drop Event Listeners
    window.addEventListener('dragover', (e) => {
        e.preventDefault();
    }, false);
    window.addEventListener('drop', (e) => {
        e.preventDefault();
    }, false);

    ['dragenter', 'dragover'].forEach(eventName => {
        dropZone.addEventListener(eventName, (e) => {
            e.preventDefault();
            e.stopPropagation();
            dropZone.classList.add('dragover');
        }, false);
    });

    ['dragleave', 'drop'].forEach(eventName => {
        dropZone.addEventListener(eventName, (e) => {
            e.preventDefault();
            e.stopPropagation();
            dropZone.classList.remove('dragover');
        }, false);
    });

    dropZone.addEventListener('drop', (e) => {
        const dt = e.dataTransfer;
        const file = dt.files[0];
        if (file) {
            readFileContent(file);
        }
    });

    function readFileContent(file) {
        if (file.size > 1.5 * 1024 * 1024) {
            alert('File is too large. Please upload a file smaller than 1.5MB.');
            return;
        }

        const reader = new FileReader();
        const dropZoneText = dropZone.querySelector('.drop-zone-text');
        const originalHtml = dropZoneText.innerHTML;

        reader.onload = function (e) {
            textInput.value = e.target.result;
            updateLiveCounters();

            // Play chime on successful file load
            gameAudio.playChime();

            // Visual feedback of loaded file
            dropZoneText.innerHTML = `<span style="color: var(--primary); font-weight: 500;">✓ Loaded: ${escapeHtml(file.name)} (${(file.size / 1024).toFixed(1)} KB)</span>`;

            // Restore original text after 4 seconds
            setTimeout(() => {
                dropZoneText.innerHTML = originalHtml;
            }, 4000);

            // Automatically trigger analysis
            performAnalysis();
        };
        reader.readAsText(file);
    }

    // Simple HTML escaping helper to prevent XSS issues when rendering raw text outputs
    function escapeHtml(unsafe) {
        return unsafe
            .replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;")
            .replace(/"/g, "&quot;")
            .replace(/'/g, "&#039;");
    }

    // --- Dino Game Controller & Offline Detection ---
    function getThemeColors() {
        const style = getComputedStyle(document.documentElement);
        return {
            bg: style.getPropertyValue('--bg-app').trim() || '#f9f5f5ff',
            primary: style.getPropertyValue('--primary').trim() || '#0a0800ff',
            text: style.getPropertyValue('--text-primary').trim() || '#460eedff',
            muted: style.getPropertyValue('--text-muted').trim() || '#2c2b27ff'
        };
    }

    class RetroAudio {
        constructor() {
            this.ctx = null;
        }
        init() {
            if (!this.ctx) {
                this.ctx = new (window.AudioContext || window.webkitAudioContext)();
            }
        }
        playJump(pitchFactor = 1.0) {
            this.init();
            if (!this.ctx) return;
            const osc = this.ctx.createOscillator();
            const gain = this.ctx.createGain();
            osc.type = 'square';
            osc.frequency.setValueAtTime(150 * pitchFactor, this.ctx.currentTime);
            osc.frequency.exponentialRampToValueAtTime(800 * pitchFactor, this.ctx.currentTime + 0.12);
            gain.gain.setValueAtTime(0.06, this.ctx.currentTime);
            gain.gain.exponentialRampToValueAtTime(0.01, this.ctx.currentTime + 0.12);
            osc.connect(gain);
            gain.connect(this.ctx.destination);
            osc.start();
            osc.stop(this.ctx.currentTime + 0.12);
        }
        playDuck() {
            this.init();
            if (!this.ctx) return;
            const osc = this.ctx.createOscillator();
            const gain = this.ctx.createGain();
            osc.type = 'triangle';
            osc.frequency.setValueAtTime(300, this.ctx.currentTime);
            osc.frequency.exponentialRampToValueAtTime(100, this.ctx.currentTime + 0.1);
            gain.gain.setValueAtTime(0.08, this.ctx.currentTime);
            gain.gain.exponentialRampToValueAtTime(0.01, this.ctx.currentTime + 0.1);
            osc.connect(gain);
            gain.connect(this.ctx.destination);
            osc.start();
            osc.stop(this.ctx.currentTime + 0.1);
        }
        playClick(pitchFactor = 1.0) {
            this.init();
            if (!this.ctx) return;
            const osc = this.ctx.createOscillator();
            const gain = this.ctx.createGain();
            osc.type = 'triangle';
            osc.frequency.setValueAtTime(600 * pitchFactor, this.ctx.currentTime);
            osc.frequency.exponentialRampToValueAtTime(300 * pitchFactor, this.ctx.currentTime + 0.06);
            gain.gain.setValueAtTime(0.05, this.ctx.currentTime);
            gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + 0.06);
            osc.connect(gain);
            gain.connect(this.ctx.destination);
            osc.start();
            osc.stop(this.ctx.currentTime + 0.06);
        }
        playChime() {
            this.init();
            if (!this.ctx) return;
            const now = this.ctx.currentTime;
            const playTone = (time, freq) => {
                const osc = this.ctx.createOscillator();
                const gain = this.ctx.createGain();
                osc.type = 'sine';
                osc.frequency.setValueAtTime(freq, time);
                gain.gain.setValueAtTime(0.04, time);
                gain.gain.exponentialRampToValueAtTime(0.001, time + 0.25);
                osc.connect(gain);
                gain.connect(this.ctx.destination);
                osc.start(time);
                osc.stop(time + 0.25);
            };
            playTone(now, 523.25); // C5
            playTone(now + 0.08, 659.25); // E5
            playTone(now + 0.16, 783.99); // G5
            playTone(now + 0.24, 1046.50); // C6
        }
        playRoar() {
            this.init();
            if (!this.ctx) return;
            const now = this.ctx.currentTime;

            // Create low guttural growling noise
            const bufferSize = this.ctx.sampleRate * 1.5;
            const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
            const data = buffer.getChannelData(0);
            for (let i = 0; i < bufferSize; i++) {
                data[i] = Math.random() * 2 - 1;
            }

            const noise = this.ctx.createBufferSource();
            noise.buffer = buffer;

            const filter = this.ctx.createBiquadFilter();
            filter.type = 'bandpass';
            filter.frequency.setValueAtTime(160, now);
            filter.frequency.exponentialRampToValueAtTime(50, now + 1.2);
            filter.Q.setValueAtTime(6.0, now);

            const osc = this.ctx.createOscillator();
            osc.type = 'sawtooth';
            osc.frequency.setValueAtTime(75, now);
            osc.frequency.exponentialRampToValueAtTime(25, now + 1.5);

            const mod = this.ctx.createOscillator();
            mod.type = 'sawtooth';
            mod.frequency.setValueAtTime(32, now);
            mod.frequency.linearRampToValueAtTime(12, now + 1.5);

            const modGain = this.ctx.createGain();
            modGain.gain.setValueAtTime(25, now);

            mod.connect(modGain);
            modGain.connect(osc.frequency);

            const mainGain = this.ctx.createGain();
            mainGain.gain.setValueAtTime(0.01, now);
            mainGain.gain.linearRampToValueAtTime(0.38, now + 0.25);
            mainGain.gain.exponentialRampToValueAtTime(0.01, now + 1.5);

            const noiseGain = this.ctx.createGain();
            noiseGain.gain.setValueAtTime(0.06, now);
            noiseGain.gain.linearRampToValueAtTime(0.20, now + 0.35);
            noiseGain.gain.exponentialRampToValueAtTime(0.01, now + 1.25);

            noise.connect(filter);
            filter.connect(noiseGain);
            noiseGain.connect(this.ctx.destination);

            osc.connect(mainGain);
            mainGain.connect(this.ctx.destination);

            noise.start(now);
            osc.start(now);
            mod.start(now);

            noise.stop(now + 1.5);
            osc.stop(now + 1.5);
            mod.stop(now + 1.5);
        }
        playMilestone() {
            this.init();
            if (!this.ctx) return;
            const now = this.ctx.currentTime;
            const playBeep = (time, freq) => {
                const osc = this.ctx.createOscillator();
                const gain = this.ctx.createGain();
                osc.type = 'square';
                osc.frequency.setValueAtTime(freq, time);
                gain.gain.setValueAtTime(0.06, time);
                gain.gain.exponentialRampToValueAtTime(0.01, time + 0.08);
                osc.connect(gain);
                gain.connect(this.ctx.destination);
                osc.start(time);
                osc.stop(time + 0.08);
            };
            playBeep(now, 880);
            playBeep(now + 0.1, 880);
        }
        playCrash() {
            this.init();
            if (!this.ctx) return;
            const osc = this.ctx.createOscillator();
            const gain = this.ctx.createGain();
            osc.type = 'sawtooth';
            osc.frequency.setValueAtTime(100, this.ctx.currentTime);
            osc.frequency.linearRampToValueAtTime(20, this.ctx.currentTime + 0.35);
            gain.gain.setValueAtTime(0.1, this.ctx.currentTime);
            gain.gain.exponentialRampToValueAtTime(0.01, this.ctx.currentTime + 0.35);
            osc.connect(gain);
            gain.connect(this.ctx.destination);
            osc.start();
            osc.stop(this.ctx.currentTime + 0.35);
        }
        playSadSaxophone() {
            this.init();
            if (!this.ctx) return;
            const now = this.ctx.currentTime;
            const melody = [
                { freq: 329.63, duration: 0.35, delay: 0.0 },
                { freq: 392.00, duration: 0.35, delay: 0.4 },
                { freq: 440.00, duration: 0.45, delay: 0.8 },
                { freq: 466.16, duration: 0.25, delay: 1.3 },
                { freq: 440.00, duration: 0.35, delay: 1.6 },
                { freq: 392.00, duration: 0.45, delay: 2.05 },
                { freq: 329.63, duration: 1.4, delay: 2.6, bendTo: 293.66 }
            ];
            melody.forEach(note => {
                const noteStart = now + note.delay;
                const osc1 = this.ctx.createOscillator();
                const osc2 = this.ctx.createOscillator();
                const filter = this.ctx.createBiquadFilter();
                const gain = this.ctx.createGain();
                
                osc1.type = 'sawtooth';
                osc2.type = 'triangle';
                
                osc1.frequency.setValueAtTime(note.freq, noteStart);
                osc2.frequency.setValueAtTime(note.freq * 1.005, noteStart);
                
                filter.type = 'lowpass';
                filter.frequency.setValueAtTime(800, noteStart);
                filter.Q.setValueAtTime(2.0, noteStart);
                
                const lfo = this.ctx.createOscillator();
                const lfoGain = this.ctx.createGain();
                lfo.frequency.value = 5.5;
                lfoGain.gain.value = note.freq * 0.015;
                lfo.connect(lfoGain);
                lfoGain.connect(osc1.frequency);
                lfoGain.connect(osc2.frequency);
                
                gain.gain.setValueAtTime(0, noteStart);
                gain.gain.linearRampToValueAtTime(0.08, noteStart + 0.08);
                gain.gain.setValueAtTime(0.08, noteStart + note.duration - 0.1);
                gain.gain.exponentialRampToValueAtTime(0.001, noteStart + note.duration);
                
                if (note.bendTo) {
                    osc1.frequency.linearRampToValueAtTime(note.bendTo, noteStart + note.duration);
                    osc2.frequency.linearRampToValueAtTime(note.bendTo * 1.005, noteStart + note.duration);
                }
                
                osc1.connect(filter);
                osc2.connect(filter);
                filter.connect(gain);
                gain.connect(this.ctx.destination);
                
                lfo.start(noteStart);
                osc1.start(noteStart);
                osc2.start(noteStart);
                
                lfo.stop(noteStart + note.duration);
                osc1.stop(noteStart + note.duration);
                osc2.stop(noteStart + note.duration);
            });
        }
    }
    const gameAudio = new RetroAudio();

    // Retro Dino Pixel Grids (17 columns x 19 rows)
    const DINO_RUN1 = [
        [0, 0, 0, 0, 0, 1, 1, 1, 1, 1, 1, 1, 1, 1, 0, 0, 0],
        [0, 0, 0, 0, 0, 1, 1, 1, 1, 1, 1, 1, 1, 1, 0, 0, 0],
        [0, 0, 0, 0, 0, 1, 1, 0, 1, 1, 1, 1, 1, 1, 0, 0, 0],
        [0, 0, 0, 0, 0, 1, 1, 1, 1, 1, 1, 1, 1, 1, 0, 0, 0],
        [0, 0, 0, 0, 0, 1, 1, 1, 1, 1, 1, 0, 0, 0, 0, 0, 0],
        [0, 0, 0, 0, 0, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 0],
        [0, 0, 0, 0, 0, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 0],
        [0, 0, 0, 0, 0, 1, 1, 1, 1, 1, 1, 1, 0, 0, 0, 0, 0],
        [0, 0, 0, 0, 0, 1, 1, 1, 1, 1, 1, 0, 0, 0, 0, 0, 0],
        [0, 0, 1, 1, 1, 1, 1, 1, 1, 1, 1, 0, 0, 0, 0, 0, 0],
        [0, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 0, 0, 0, 0],
        [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 0, 0, 0, 0],
        [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 0, 0, 0, 0],
        [0, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 0, 0, 0, 0, 0],
        [0, 0, 1, 1, 1, 1, 1, 1, 1, 1, 1, 0, 0, 0, 0, 0, 0],
        [0, 0, 0, 1, 1, 1, 1, 1, 1, 1, 0, 0, 0, 0, 0, 0, 0],
        [0, 0, 0, 0, 1, 1, 0, 0, 1, 1, 0, 0, 0, 0, 0, 0, 0],
        [0, 0, 0, 0, 1, 0, 0, 0, 1, 1, 0, 0, 0, 0, 0, 0, 0],
        [0, 0, 0, 1, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]
    ];

    const DINO_RUN2 = [
        [0, 0, 0, 0, 0, 1, 1, 1, 1, 1, 1, 1, 1, 1, 0, 0, 0],
        [0, 0, 0, 0, 0, 1, 1, 1, 1, 1, 1, 1, 1, 1, 0, 0, 0],
        [0, 0, 0, 0, 0, 1, 1, 0, 1, 1, 1, 1, 1, 1, 0, 0, 0],
        [0, 0, 0, 0, 0, 1, 1, 1, 1, 1, 1, 1, 1, 1, 0, 0, 0],
        [0, 0, 0, 0, 0, 1, 1, 1, 1, 1, 1, 0, 0, 0, 0, 0, 0],
        [0, 0, 0, 0, 0, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 0],
        [0, 0, 0, 0, 0, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 0],
        [0, 0, 0, 0, 0, 1, 1, 1, 1, 1, 1, 1, 0, 0, 0, 0, 0],
        [0, 0, 0, 0, 0, 1, 1, 1, 1, 1, 1, 0, 0, 0, 0, 0, 0],
        [0, 0, 1, 1, 1, 1, 1, 1, 1, 1, 1, 0, 0, 0, 0, 0, 0],
        [0, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 0, 0, 0, 0],
        [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 0, 0, 0, 0],
        [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 0, 0, 0, 0],
        [0, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 0, 0, 0, 0, 0],
        [0, 0, 1, 1, 1, 1, 1, 1, 1, 1, 1, 0, 0, 0, 0, 0, 0],
        [0, 0, 0, 1, 1, 1, 1, 1, 1, 1, 0, 0, 0, 0, 0, 0, 0],
        [0, 0, 0, 0, 1, 1, 0, 0, 1, 1, 0, 0, 0, 0, 0, 0, 0],
        [0, 0, 0, 0, 1, 1, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0],
        [0, 0, 0, 0, 0, 0, 0, 1, 1, 0, 0, 0, 0, 0, 0, 0, 0]
    ];

    const DINO_DUCK1 = [
        [0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 0],
        [0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 0, 0, 1, 1, 0],
        [0, 0, 0, 0, 0, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
        [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
        [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 0],
        [0, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 0, 0, 0, 0, 0, 0, 0, 0],
        [0, 0, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 0, 0, 0, 0, 0, 0, 0, 0],
        [0, 0, 0, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0],
        [0, 0, 0, 0, 1, 1, 1, 1, 1, 1, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
        [0, 0, 0, 0, 0, 1, 1, 0, 0, 1, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
        [0, 0, 0, 0, 1, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]
    ];

    const DINO_DUCK2 = [
        [0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 0],
        [0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 0, 0, 1, 1, 0],
        [0, 0, 0, 0, 0, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
        [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
        [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 0],
        [0, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 0, 0, 0, 0, 0, 0, 0, 0],
        [0, 0, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 0, 0, 0, 0, 0, 0, 0, 0],
        [0, 0, 0, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0],
        [0, 0, 0, 0, 1, 1, 1, 1, 1, 1, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
        [0, 0, 0, 0, 0, 1, 1, 0, 0, 1, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
        [0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]
    ];

    function drawPixelSprite(ctx, x, y, grid, pixelSize, color) {
        ctx.fillStyle = color;
        for (let r = 0; r < grid.length; r++) {
            const row = grid[r];
            for (let c = 0; c < row.length; c++) {
                if (row[c] === 1) {
                    ctx.fillRect(x + c * pixelSize, y + r * pixelSize, pixelSize, pixelSize);
                }
            }
        }
    }

    function drawGentlemanPixelDino(ctx, x, y, width, height, colors, frame, jumping, ducking) {
        const pixelSize = ducking ? Math.round(width / 22) : Math.round(width / 17);
        const grid = ducking ?
            (Math.floor(frame / 6) % 2 === 0 ? DINO_DUCK1 : DINO_DUCK2) :
            (jumping ? DINO_RUN1 : (Math.floor(frame / 6) % 2 === 0 ? DINO_RUN1 : DINO_RUN2));

        drawPixelSprite(ctx, x, y, grid, pixelSize, colors.text);

        // Draw Gentleman Top Hat
        ctx.fillStyle = colors.text;
        ctx.beginPath();
        if (ducking) {
            ctx.rect(x + 14 * pixelSize, y - 1 * pixelSize, 9 * pixelSize, 1.5 * pixelSize); // Brim
            ctx.rect(x + 16 * pixelSize, y - 8 * pixelSize, 6 * pixelSize, 7 * pixelSize); // Crown
            ctx.fill();
            ctx.fillStyle = colors.primary;
            ctx.fillRect(x + 16 * pixelSize, y - 3 * pixelSize, 6 * pixelSize, 1.5 * pixelSize); // Ribbon
        } else {
            ctx.rect(x + 5 * pixelSize, y - 1 * pixelSize, 11 * pixelSize, 1.8 * pixelSize); // Brim
            ctx.rect(x + 7 * pixelSize, y - 9 * pixelSize, 7 * pixelSize, 8 * pixelSize); // Crown
            ctx.fill();
            ctx.fillStyle = colors.primary;
            ctx.fillRect(x + 7 * pixelSize, y - 3 * pixelSize, 7 * pixelSize, 1.5 * pixelSize); // Ribbon
        }

        // Draw Gentleman Monocle
        const eyeX = ducking ? x + 19.5 * pixelSize : x + 7.5 * pixelSize;
        const eyeY = ducking ? y + 1.5 * pixelSize : y + 2.5 * pixelSize;

        ctx.strokeStyle = colors.primary;
        ctx.lineWidth = 0.8 * pixelSize;
        ctx.beginPath();
        ctx.arc(eyeX, eyeY, 1.4 * pixelSize, 0, Math.PI * 2);
        ctx.stroke();

        ctx.strokeStyle = colors.muted;
        ctx.lineWidth = 0.5 * pixelSize;
        ctx.beginPath();
        if (ducking) {
            ctx.moveTo(eyeX - 1.4 * pixelSize, eyeY);
            ctx.quadraticCurveTo(eyeX - 3.5 * pixelSize, eyeY + 4 * pixelSize, x + 13 * pixelSize, y + 6 * pixelSize);
        } else {
            ctx.moveTo(eyeX - 1.4 * pixelSize, eyeY);
            ctx.quadraticCurveTo(eyeX - 3.5 * pixelSize, eyeY + 6 * pixelSize, x + 4 * pixelSize, y + 10 * pixelSize);
        }
        ctx.stroke();
    }

    function drawPixelCactus(ctx, x, y, width, height, colors) {
        ctx.fillStyle = colors.text;
        const s = 2; // pixel block size
        ctx.fillRect(x + Math.round(width * 0.35), y, Math.round(width * 0.3), height); // trunk

        // Left branch
        const branchLY = y + Math.round(height * 0.25);
        const branchLH = Math.round(height * 0.4);
        ctx.fillRect(x + Math.round(width * 0.1), branchLY, Math.round(width * 0.18), branchLH);
        ctx.fillRect(x + Math.round(width * 0.1), branchLY + branchLH - 4, Math.round(width * 0.4), 4);

        // Right branch
        const branchRY = y + Math.round(height * 0.15);
        const branchRH = Math.round(height * 0.45);
        ctx.fillRect(x + Math.round(width * 0.72), branchRY, Math.round(width * 0.18), branchRH);
        ctx.fillRect(x + Math.round(width * 0.42), branchRY + branchRH - 4, Math.round(width * 0.4), 4);

        // Spike accents
        ctx.fillStyle = colors.primary;
        ctx.fillRect(x + Math.round(width * 0.5), y + 4, s, s);
        ctx.fillRect(x + Math.round(width * 0.2), branchLY + 4, s, s);
        ctx.fillRect(x + Math.round(width * 0.8), branchRY + 6, s, s);
    }

    function drawPixelCloud(ctx, x, y, colors) {
        ctx.fillStyle = colors.muted;
        const s = 2.5;
        ctx.fillRect(x + 6 * s, y + 4 * s, 18 * s, 5 * s);
        ctx.fillRect(x + 10 * s, y, 10 * s, 4 * s);
        ctx.fillRect(x + 2 * s, y + 6 * s, 26 * s, 3 * s);
    }

    function drawPixelPterodactyl(ctx, x, y, width, height, colors, frame) {
        ctx.fillStyle = colors.text;
        const s = Math.round(width / 16);

        ctx.fillRect(x + 4 * s, y + 4 * s, 7 * s, 3 * s); // body
        ctx.fillRect(x + 11 * s, y + 3 * s, 2 * s, 3 * s); // head
        ctx.fillRect(x + 13 * s, y + 3 * s, 3 * s, 2 * s); // beak
        ctx.fillRect(x, y + 5 * s, 4 * s, 2 * s); // tail

        // Flapping wings
        ctx.fillStyle = colors.primary;
        const isWingUp = Math.floor(frame / 6) % 2 === 0;
        if (isWingUp) {
            ctx.fillRect(x + 6 * s, y - 2 * s, 2 * s, 6 * s);
            ctx.fillRect(x + 5 * s, y - 1 * s, 1 * s, 3 * s);
        } else {
            ctx.fillRect(x + 6 * s, y + 7 * s, 2 * s, 6 * s);
            ctx.fillRect(x + 8 * s, y + 7 * s, 1 * s, 4 * s);
        }
    }

    class DinoGame {
        constructor(canvasId, onGameOverCallback) {
            this.canvas = document.getElementById(canvasId);
            this.ctx = this.canvas.getContext('2d');
            this.onGameOver = onGameOverCallback;
            this.animationFrameId = null;

            this.gravity = 0.52;
            this.doubleGravity = 1.6;
            this.reset();

            this.boundKeyDown = this.handleKeyDown.bind(this);
            this.boundKeyUp = this.handleKeyUp.bind(this);
            this.boundCanvasClick = this.handleCanvasClick.bind(this);
        }

        start() {
            if (this.isPlaying) return;
            this.isPlaying = true;
            this.isGameOver = false;
            window.addEventListener('keydown', this.boundKeyDown);
            window.addEventListener('keyup', this.boundKeyUp);
            this.canvas.addEventListener('click', this.boundCanvasClick);
            this.loop();
        }

        stop() {
            this.isPlaying = false;
            if (this.animationFrameId) {
                cancelAnimationFrame(this.animationFrameId);
            }
            window.removeEventListener('keydown', this.boundKeyDown);
            window.removeEventListener('keyup', this.boundKeyUp);
            this.canvas.removeEventListener('click', this.boundCanvasClick);
        }

        reset() {
            this.score = 0;
            this.highScore = parseInt(localStorage.getItem('concordance_dino_highscore')) || 0;
            this.isPlaying = false;
            this.isGameOver = false;
            this.speed = 4.5;
            this.obstacles = [];
            this.clouds = [];
            this.groundBumps = [];
            this.spawnTimer = 0;
            this.frame = 0;
            this.lastMilestone = 0;
            this.isNightMode = false;
            this.flashFrame = 0;
            this.lastRoarThreshold = 0;

            this.dino = {
                x: 50,
                y: 0,
                width: 34,
                height: 38,
                vy: 0,
                jumpForce: 9.6,
                groundY: this.canvas.height - 35,
                jumping: false,
                ducking: false
            };
            this.dino.y = this.dino.groundY - this.dino.height;
        }

        jump(pitchFactor = 1.0) {
            if (!this.dino.jumping && !this.dino.ducking) {
                this.dino.vy = -this.dino.jumpForce;
                this.dino.jumping = true;
                gameAudio.playJump(pitchFactor);
            }
        }

        handleKeyDown(e) {
            if (e.code === 'Space' || e.code === 'ArrowUp') {
                e.preventDefault();
                if (this.isGameOver) {
                    gameAudio.playClick(0.9);
                    this.reset();
                    this.start();
                } else {
                    this.jump(1.0);
                }
            }
            if (e.code === 'ArrowDown') {
                e.preventDefault();
                if (!this.isGameOver) {
                    if (!this.dino.ducking && !this.dino.jumping) {
                        gameAudio.playDuck();
                    }
                    this.dino.ducking = true;
                    if (this.dino.jumping) {
                        this.dino.vy += 4.5; // Fast fall
                    }
                }
            }
        }

        handleKeyUp(e) {
            if (e.code === 'ArrowDown') {
                this.dino.ducking = false;
            }
        }

        handleCanvasClick(e) {
            e.preventDefault();
            if (this.isGameOver) {
                gameAudio.playClick(0.9);
                this.reset();
                this.start();
            } else {
                const rect = this.canvas.getBoundingClientRect();
                const clickX = e.clientX - rect.left;
                const pitchFactor = 0.6 + (clickX / rect.width) * 1.2;
                this.jump(pitchFactor);
            }
        }

        spawnObstacle() {
            const isBird = this.score > 150 && Math.random() < 0.35;
            if (isBird) {
                const heights = [this.dino.groundY - 15, this.dino.groundY - 35, this.dino.groundY - 62];
                const flyY = heights[Math.floor(Math.random() * heights.length)];
                this.obstacles.push({
                    type: 'bird',
                    x: this.canvas.width,
                    y: flyY,
                    width: 32,
                    height: 24
                });
            } else {
                const heights = [24, 34, 44];
                const h = heights[Math.floor(Math.random() * heights.length)];
                const isGroup = Math.random() < 0.3;
                this.obstacles.push({
                    type: 'cactus',
                    x: this.canvas.width,
                    y: this.dino.groundY - h,
                    width: isGroup ? 30 : 16,
                    height: h
                });
            }
        }

        spawnCloud() {
            if (Math.random() < 0.012 && this.clouds.length < 5) {
                this.clouds.push({
                    x: this.canvas.width,
                    y: 20 + Math.random() * 55,
                    speed: 0.4 + Math.random() * 0.6
                });
            }
        }

        loop() {
            if (!this.isPlaying) return;
            this.frame++;
            this.update();
            this.draw();

            if (!this.isGameOver) {
                this.animationFrameId = requestAnimationFrame(() => this.loop());
            }
        }

        update() {
            this.score += 0.15;
            this.speed += 0.0022;

            // T-Rex roar after every 250 points
            const currentRoarThreshold = Math.floor(this.score / 250);
            if (currentRoarThreshold > this.lastRoarThreshold) {
                this.lastRoarThreshold = currentRoarThreshold;
                gameAudio.playRoar();
                this.flashFrame = 35; // Trigger a long screen flash/shake for the roar
            }

            // Audio milestone beeps every 100 points
            const currentMilestone = Math.floor(this.score / 100);
            if (currentMilestone > this.lastMilestone) {
                this.lastMilestone = currentMilestone;
                gameAudio.playMilestone();
                this.flashFrame = 15; // Trigger milestone screen inversion flash

                // Day/Night flip every 700 points
                if (currentMilestone % 7 === 0) {
                    this.isNightMode = !this.isNightMode;
                }
            }

            // Ground elements
            if (this.groundBumps.length === 0) {
                for (let i = 0; i < 15; i++) {
                    this.groundBumps.push({
                        x: Math.random() * this.canvas.width,
                        y: this.dino.groundY + 4 + Math.random() * 20,
                        length: 2 + Math.random() * 8
                    });
                }
            }
            this.groundBumps.forEach(bump => {
                bump.x -= this.speed;
                if (bump.x < -20) {
                    bump.x = this.canvas.width + Math.random() * 20;
                }
            });

            // Clouds
            this.spawnCloud();
            this.clouds.forEach((cloud, idx) => {
                cloud.x -= cloud.speed;
                if (cloud.x < -100) {
                    this.clouds.splice(idx, 1);
                }
            });

            // Hitbox adjustment based on ducking vs standing
            if (this.dino.ducking && !this.dino.jumping) {
                this.dino.height = 22;
                this.dino.width = 44;
            } else {
                this.dino.height = 38;
                this.dino.width = 34;
            }

            // Gravity updates
            const currentGravity = (this.dino.ducking && this.dino.jumping) ? this.doubleGravity : this.gravity;
            this.dino.vy += currentGravity;
            this.dino.y += this.dino.vy;

            if (this.dino.y > this.dino.groundY - this.dino.height) {
                this.dino.y = this.dino.groundY - this.dino.height;
                this.dino.vy = 0;
                this.dino.jumping = false;
            }

            this.spawnTimer++;
            const spawnInterval = Math.max(55, 110 - Math.floor(this.speed * 4));
            if (this.spawnTimer > spawnInterval) {
                if (Math.random() < 0.45) {
                    this.spawnObstacle();
                    this.spawnTimer = 0;
                }
            }

            for (let i = this.obstacles.length - 1; i >= 0; i--) {
                const obs = this.obstacles[i];
                obs.x -= this.speed;

                // Classic bounding box collision checks
                if (
                    this.dino.x < obs.x + obs.width &&
                    this.dino.x + this.dino.width > obs.x &&
                    this.dino.y < obs.y + obs.height &&
                    this.dino.y + this.dino.height > obs.y
                ) {
                    this.isGameOver = true;
                    this.isPlaying = false;
                    gameAudio.playSadSaxophone();

                    const finalScore = Math.floor(this.score);
                    const earlierHighScore = this.highScore;
                    if (finalScore > this.highScore) {
                        this.highScore = finalScore;
                        localStorage.setItem('concordance_dino_highscore', this.highScore);
                    }

                    if (this.onGameOver) {
                        this.onGameOver(finalScore, earlierHighScore);
                    }
                    break;
                }

                if (obs.x + obs.width < 0) {
                    this.obstacles.splice(i, 1);
                }
            }
        }

        draw() {
            let colors = getThemeColors();
            const ctx = this.ctx;

            // Inversion milestone flash logic or Night Mode
            const activeInversion = (this.flashFrame > 0 && Math.floor(this.flashFrame / 3) % 2 === 0) ? !this.isNightMode : this.isNightMode;
            if (this.flashFrame > 0) this.flashFrame--;

            // Screen shake during roar (roar duration: first 15 points of each 250 point milestone)
            const scoreMod = this.score % 250;
            const isRoaring = this.score >= 250 && scoreMod >= 0 && scoreMod < 15;
            if (isRoaring && this.flashFrame > 0) {
                const dx = (Math.random() - 0.5) * 6;
                const dy = (Math.random() - 0.5) * 5;
                ctx.save();
                ctx.translate(dx, dy);
            }

            if (activeInversion) {
                ctx.fillStyle = colors.text;
                ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
                colors = {
                    bg: colors.text,
                    text: colors.bg,
                    primary: colors.primary,
                    muted: colors.muted
                };
            } else {
                ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
            }

            // Draw Ground line
            ctx.strokeStyle = colors.muted;
            ctx.lineWidth = 1.5;
            ctx.beginPath();
            ctx.moveTo(0, this.dino.groundY);
            ctx.lineTo(this.canvas.width, this.dino.groundY);
            ctx.stroke();

            // Draw ground detail bumps
            ctx.lineWidth = 1;
            ctx.beginPath();
            this.groundBumps.forEach(bump => {
                ctx.moveTo(bump.x, bump.y);
                ctx.lineTo(bump.x + bump.length, bump.y);
            });
            ctx.stroke();

            // Draw clouds
            this.clouds.forEach(cloud => {
                drawPixelCloud(ctx, cloud.x, cloud.y, colors);
            });

            // Draw Night Mode stars
            if (this.isNightMode) {
                ctx.fillStyle = colors.primary;
                ctx.fillRect(100, 30, 2, 2);
                ctx.fillRect(220, 15, 2, 2);
                ctx.fillRect(340, 40, 2, 2);
                ctx.fillRect(450, 25, 2, 2);
            }

            // Draw retro pixel-art T-Rex character
            drawGentlemanPixelDino(ctx, this.dino.x, this.dino.y, this.dino.width, this.dino.height, colors, this.frame, this.dino.jumping, this.dino.ducking);

            // Draw retro obstacles
            this.obstacles.forEach(obs => {
                if (obs.type === 'bird') {
                    drawPixelPterodactyl(ctx, obs.x, obs.y, obs.width, obs.height, colors, this.frame);
                } else {
                    drawPixelCactus(ctx, obs.x, obs.y, obs.width, obs.height, colors);
                }
            });

            // Draw Score and High Score retro text layout
            ctx.fillStyle = colors.primary;
            ctx.font = `italic 500 16px Cormorant Garamond`;
            ctx.fillText(`HI: ${String(this.highScore).padStart(5, '0')}   ${String(Math.floor(this.score)).padStart(5, '0')}`, this.canvas.width - 140, 25);

            if (this.isGameOver) {
                ctx.fillStyle = 'rgba(0, 0, 0, 0.55)';
                ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);

                ctx.fillStyle = colors.primary;
                ctx.font = `italic 24px Cormorant Garamond`;
                ctx.textAlign = 'center';
                ctx.fillText('G A M E   O V E R', this.canvas.width / 2, this.canvas.height / 2 - 10);

                ctx.fillStyle = colors.text;
                ctx.font = `11px JetBrains Mono`;
                ctx.fillText(`Word limit unlocked: ${Math.max(250, Math.floor(this.score))} words`, this.canvas.width / 2, this.canvas.height / 2 + 15);
                ctx.fillText('Press SPACE, UP or TAP to play again', this.canvas.width / 2, this.canvas.height / 2 + 35);
                ctx.textAlign = 'left';
            }

            if (isRoaring && this.flashFrame > 0) {
                ctx.restore();
            }
        }
    }

    const dinoModal = document.getElementById('dinoModal');
    const closeDinoModalBtn = document.getElementById('closeDinoModalBtn');
    const restartDinoBtn = document.getElementById('restartDinoBtn');
    const closeDinoGameBtn = document.getElementById('closeDinoGameBtn');
    const playDinoTrigger = document.getElementById('playDinoTrigger');
    const offlineOverlay = document.getElementById('offlineOverlay');

    let activeGame = null;
    let offlineGame = null;

    function startDinoModalGame() {
        dinoModal.classList.add('active');
        if (activeGame) activeGame.stop();
        activeGame = new DinoGame('dinoCanvas', (score, earlierHighScore) => {
            handleDinoGameOver(score, earlierHighScore);
        });
        activeGame.reset();
        activeGame.start();
    }

    function closeDinoModalGame() {
        dinoModal.classList.remove('active');
        if (activeGame) {
            activeGame.stop();
            activeGame = null;
        }
    }

    function handleDinoGameOver(score, earlierHighScore) {
        if (score > wordLimit) {
            wordLimit = score;
            sessionStorage.setItem('concordance_word_limit', wordLimit);
            if (wordLimitText) {
                wordLimitText.textContent = `/${wordLimit}`;
            }
            updateLiveCounters();
        } else if (score < earlierHighScore) {
            wordLimit = 250;
            sessionStorage.setItem('concordance_word_limit', wordLimit);
            if (wordLimitText) {
                wordLimitText.textContent = `/${wordLimit}`;
            }
            updateLiveCounters();
        }
    }

    if (playDinoTrigger) {
        playDinoTrigger.addEventListener('click', (e) => {
            e.preventDefault();
            gameAudio.playClick(1.3);
            startDinoModalGame();
        });
    }

    if (closeDinoModalBtn) {
        closeDinoModalBtn.addEventListener('click', () => {
            gameAudio.playClick(0.7);
            closeDinoModalGame();
        });
    }
    if (closeDinoGameBtn) {
        closeDinoGameBtn.addEventListener('click', () => {
            gameAudio.playClick(0.75);
            closeDinoModalGame();
        });
    }
    if (restartDinoBtn) {
        restartDinoBtn.addEventListener('click', () => {
            gameAudio.playClick(1.0);
            if (activeGame) {
                activeGame.reset();
                activeGame.start();
            }
        });
    }

    dinoModal.addEventListener('click', (e) => {
        if (e.target === dinoModal) {
            closeDinoModalGame();
        }
    });

    function handleOfflineState() {
        // Bypass the offline overlay lockout since this application is served locally on localhost
        console.log("Connection state: " + (navigator.onLine ? "Online" : "Offline") + " (Localhost mode)");
    }

    window.addEventListener('offline', handleOfflineState);
    window.addEventListener('online', handleOfflineState);

    // Initial check
    handleOfflineState();
});
