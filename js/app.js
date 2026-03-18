/**
 * Main Application Logic
 * Orchestrates the tuner functionality
 */

// Global instances
let audioProcessor = null;
let toneGenerator = null;
let currentTuning = 'arabic';
let isRunning = false;
let animationFrameId = null;

// DOM elements
let elements = {};

/**
 * Initialize the application
 */
document.addEventListener('DOMContentLoaded', () => {
    // Cache DOM elements
    elements = {
        startButton: document.getElementById('start-button'),
        tuningSelect: document.getElementById('tuning-select'),
        micStatus: document.getElementById('mic-status'),
        statusText: document.getElementById('status-text'),
        noteName: document.getElementById('note-name'),
        frequency: document.getElementById('frequency'),
        cents: document.getElementById('cents'),
        needle: document.getElementById('needle'),
        tuningStatus: document.getElementById('tuning-status'),
        stringButtons: document.querySelectorAll('.string-btn')
    };

    // Initialize tone generator
    toneGenerator = new ToneGenerator();

    // Set up event listeners
    setupEventListeners();

    // Update reference tone button labels
    updateReferenceToneLabels();
});

/**
 * Set up all event listeners
 */
function setupEventListeners() {
    // Start/Stop button
    elements.startButton.addEventListener('click', toggleTuner);

    // Tuning preset selector
    elements.tuningSelect.addEventListener('change', (e) => {
        currentTuning = e.target.value;
        updateReferenceToneLabels();
    });

    // Reference tone buttons
    elements.stringButtons.forEach(button => {
        button.addEventListener('click', (e) => {
            const stringIndex = parseInt(e.currentTarget.dataset.string);
            playReferenceString(stringIndex);
        });
    });
}

/**
 * Toggle tuner on/off
 */
async function toggleTuner() {
    if (!isRunning) {
        await startTuner();
    } else {
        stopTuner();
    }
}

/**
 * Start the tuner
 */
async function startTuner() {
    // Update UI
    elements.startButton.disabled = true;
    elements.statusText.textContent = 'Requesting microphone access...';
    elements.micStatus.className = 'status-indicator status-warning';

    // Initialize audio processor
    audioProcessor = new AudioProcessor();
    const success = await audioProcessor.init();

    if (success) {
        isRunning = true;
        elements.startButton.textContent = 'Stop Tuner';
        elements.startButton.disabled = false;
        elements.statusText.textContent = 'Tuner active - Play a string';
        elements.micStatus.className = 'status-indicator status-success';

        // Start the detection loop
        startDetectionLoop();
    } else {
        elements.startButton.disabled = false;
        elements.statusText.textContent = 'Microphone access denied';
        elements.micStatus.className = 'status-indicator status-error';
        alert('Could not access microphone. Please check your browser permissions.');
    }
}

/**
 * Stop the tuner
 */
function stopTuner() {
    isRunning = false;

    // Stop detection loop
    if (animationFrameId) {
        cancelAnimationFrame(animationFrameId);
        animationFrameId = null;
    }

    // Stop audio processor
    if (audioProcessor) {
        audioProcessor.stop();
        audioProcessor = null;
    }

    // Reset UI
    elements.startButton.textContent = 'Start Tuner';
    elements.statusText.textContent = 'Click "Start Tuner" to begin';
    elements.micStatus.className = 'status-indicator';
    elements.noteName.textContent = '-';
    elements.frequency.textContent = '-- Hz';
    elements.cents.textContent = '0';
    elements.tuningStatus.textContent = 'Play a string';
    resetNeedle();
}

/**
 * Start the pitch detection loop
 */
function startDetectionLoop() {
    if (!isRunning) return;

    // Detect pitch from microphone
    const frequency = audioProcessor.detectPitch();

    if (frequency > 0) {
        // Update display with detected frequency
        updateDisplay(frequency);
    } else {
        // No clear pitch detected
        elements.noteName.textContent = '-';
        elements.frequency.textContent = '-- Hz';
        elements.tuningStatus.textContent = 'Play a string';
    }

    // Continue loop
    animationFrameId = requestAnimationFrame(startDetectionLoop);
}

/**
 * Update the display with detected frequency
 * @param {number} frequency - Detected frequency in Hz
 */
function updateDisplay(frequency) {
    // Convert frequency to note
    const noteInfo = frequencyToNote(frequency);

    // Find closest string in current tuning
    const stringInfo = findClosestString(frequency, currentTuning);

    if (!stringInfo) return;

    // Update note display
    elements.noteName.textContent = noteInfo.fullNote;
    elements.frequency.textContent = `${frequency.toFixed(1)} Hz`;

    // Update cents display
    const cents = stringInfo.cents;
    elements.cents.textContent = cents > 0 ? `+${cents}` : `${cents}`;

    // Update needle position
    updateNeedle(cents);

    // Update tuning status
    updateTuningStatus(cents, stringInfo);

    // Highlight the closest string
    highlightString(stringInfo.stringIndex);
}

/**
 * Update the tuning needle position
 * @param {number} cents - Cents offset from target note
 */
function updateNeedle(cents) {
    // Clamp cents to -50 to +50 range for display
    const clampedCents = Math.max(-50, Math.min(50, cents));

    // Convert cents to rotation angle (-45 to +45 degrees)
    const angle = (clampedCents / 50) * 45;

    // Apply rotation to needle
    elements.needle.style.transform = `rotate(${angle}deg)`;

    // Change needle color based on tuning accuracy
    if (Math.abs(cents) <= 5) {
        elements.needle.style.stroke = '#4CAF50'; // Green - in tune
    } else if (Math.abs(cents) <= 15) {
        elements.needle.style.stroke = '#FFC107'; // Yellow - close
    } else {
        elements.needle.style.stroke = '#FF5722'; // Red - out of tune
    }
}

/**
 * Reset needle to center position
 */
function resetNeedle() {
    elements.needle.style.transform = 'rotate(0deg)';
    elements.needle.style.stroke = '#FF5722';
}

/**
 * Update tuning status message
 * @param {number} cents - Cents offset
 * @param {object} stringInfo - String information
 */
function updateTuningStatus(cents, stringInfo) {
    const absents = Math.abs(cents);
    let status = '';

    if (absents <= 5) {
        status = `✓ String ${stringInfo.stringIndex + 1} (${stringInfo.targetNote}) - IN TUNE!`;
        elements.tuningStatus.className = 'tuning-status status-in-tune';
    } else if (cents > 0) {
        status = `String ${stringInfo.stringIndex + 1} (${stringInfo.targetNote}) - TOO HIGH (tune down)`;
        elements.tuningStatus.className = 'tuning-status status-high';
    } else {
        status = `String ${stringInfo.stringIndex + 1} (${stringInfo.targetNote}) - TOO LOW (tune up)`;
        elements.tuningStatus.className = 'tuning-status status-low';
    }

    elements.tuningStatus.textContent = status;
}

/**
 * Highlight the active string in the reference tone buttons and Oud visual
 * @param {number} stringIndex - String index (0-5)
 */
function highlightString(stringIndex) {
    // Highlight reference tone buttons
    elements.stringButtons.forEach((button, index) => {
        if (index === stringIndex) {
            button.classList.add('active');
        } else {
            button.classList.remove('active');
        }
    });

    // Highlight Oud visual strings
    for (let i = 0; i < 6; i++) {
        const oudString = document.getElementById(`oud-string-${i}`);
        const oudLabel = document.getElementById(`oud-label-${i}`);

        if (oudString && oudLabel) {
            if (i === stringIndex) {
                oudString.classList.add('active');
                oudString.classList.remove('playing');
                oudLabel.classList.add('active');
            } else {
                oudString.classList.remove('active', 'playing');
                oudLabel.classList.remove('active');
            }
        }
    }
}

/**
 * Play reference tone for a specific string
 * @param {number} stringIndex - String index (0-5)
 */
function playReferenceString(stringIndex) {
    const frequency = getStringFrequency(currentTuning, stringIndex);

    if (frequency > 0) {
        // Visual feedback on button
        const button = elements.stringButtons[stringIndex];
        button.classList.add('playing');

        // Visual feedback on Oud string
        const oudString = document.getElementById(`oud-string-${stringIndex}`);
        if (oudString) {
            oudString.classList.remove('active');
            oudString.classList.add('playing');
        }

        // Play the tone
        toneGenerator.playTone(frequency, 2000);

        // Remove visual feedback after tone
        setTimeout(() => {
            button.classList.remove('playing');
            if (oudString) {
                oudString.classList.remove('playing');
            }
        }, 2000);
    }
}

/**
 * Update reference tone button labels based on current tuning
 */
function updateReferenceToneLabels() {
    const notes = getTuningNotes(currentTuning);

    notes.forEach((note, index) => {
        const noteElement = document.getElementById(`ref-note-${index}`);
        if (noteElement) {
            noteElement.textContent = note;
        }
    });
}
