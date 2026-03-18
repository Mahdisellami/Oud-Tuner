/**
 * Tone Generator
 * Generates reference tones for tuning
 */

class ToneGenerator {
    constructor() {
        this.audioContext = null;
        this.oscillator = null;
        this.gainNode = null;
        this.isPlaying = false;
    }

    /**
     * Initialize the audio context for tone generation
     */
    init() {
        if (!this.audioContext) {
            this.audioContext = new (window.AudioContext || window.webkitAudioContext)();
        }
    }

    /**
     * Play a reference tone at a specific frequency
     * @param {number} frequency - Frequency in Hz
     * @param {number} duration - Duration in milliseconds (default: 2000ms)
     */
    playTone(frequency, duration = 2000) {
        // Stop any currently playing tone
        this.stopTone();

        // Ensure audio context is initialized
        this.init();

        // Create oscillator (tone generator)
        this.oscillator = this.audioContext.createOscillator();
        this.oscillator.type = 'sine'; // Pure sine wave for clean tone
        this.oscillator.frequency.setValueAtTime(frequency, this.audioContext.currentTime);

        // Create gain node for volume control and envelope
        this.gainNode = this.audioContext.createGain();

        // Set initial volume to 0 (for fade-in)
        this.gainNode.gain.setValueAtTime(0, this.audioContext.currentTime);

        // Connect oscillator -> gain -> output
        this.oscillator.connect(this.gainNode);
        this.gainNode.connect(this.audioContext.destination);

        // Create envelope (ADSR: Attack, Decay, Sustain, Release)
        const now = this.audioContext.currentTime;
        const attackTime = 0.05;  // 50ms fade-in
        const releaseTime = 0.1;  // 100ms fade-out
        const maxVolume = 0.3;    // Max volume (0.3 to avoid being too loud)

        // Attack: fade in
        this.gainNode.gain.linearRampToValueAtTime(maxVolume, now + attackTime);

        // Sustain: hold at max volume
        const sustainDuration = (duration / 1000) - attackTime - releaseTime;
        this.gainNode.gain.setValueAtTime(maxVolume, now + attackTime + sustainDuration);

        // Release: fade out
        this.gainNode.gain.linearRampToValueAtTime(0, now + attackTime + sustainDuration + releaseTime);

        // Start the oscillator
        this.oscillator.start(now);

        // Schedule stop after duration
        this.oscillator.stop(now + (duration / 1000));

        // Clean up after tone finishes
        this.oscillator.onended = () => {
            this.cleanup();
        };

        this.isPlaying = true;
    }

    /**
     * Stop the currently playing tone
     */
    stopTone() {
        if (this.oscillator && this.isPlaying) {
            try {
                // Fade out quickly before stopping
                const now = this.audioContext.currentTime;
                this.gainNode.gain.cancelScheduledValues(now);
                this.gainNode.gain.setValueAtTime(this.gainNode.gain.value, now);
                this.gainNode.gain.linearRampToValueAtTime(0, now + 0.05);

                // Stop after fade-out
                this.oscillator.stop(now + 0.05);
            } catch (error) {
                console.error('Error stopping tone:', error);
            }
        }
        this.cleanup();
    }

    /**
     * Clean up audio nodes
     */
    cleanup() {
        if (this.oscillator) {
            try {
                this.oscillator.disconnect();
            } catch (error) {
                // Already disconnected
            }
            this.oscillator = null;
        }

        if (this.gainNode) {
            try {
                this.gainNode.disconnect();
            } catch (error) {
                // Already disconnected
            }
            this.gainNode = null;
        }

        this.isPlaying = false;
    }

    /**
     * Check if a tone is currently playing
     * @returns {boolean} Playing status
     */
    isActive() {
        return this.isPlaying;
    }
}
