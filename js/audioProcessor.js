/**
 * Audio Processor
 * Handles microphone access, audio analysis, and pitch detection
 */

class AudioProcessor {
    constructor() {
        this.audioContext = null;
        this.analyser = null;
        this.microphone = null;
        this.bufferLength = 0;
        this.dataArray = null;
        this.isRunning = false;

        // Audio configuration
        this.fftSize = 4096; // Larger FFT for better low-frequency resolution
        this.sampleRate = 44100;
    }

    /**
     * Initialize audio context and request microphone access
     * @returns {Promise<boolean>} Success status
     */
    async init() {
        try {
            // Create audio context
            this.audioContext = new (window.AudioContext || window.webkitAudioContext)();
            this.sampleRate = this.audioContext.sampleRate;

            // Request microphone access
            const stream = await navigator.mediaDevices.getUserMedia({
                audio: {
                    echoCancellation: false,
                    autoGainControl: false,
                    noiseSuppression: false
                }
            });

            // Create analyser node
            this.analyser = this.audioContext.createAnalyser();
            this.analyser.fftSize = this.fftSize;
            this.bufferLength = this.analyser.fftSize;
            this.dataArray = new Float32Array(this.bufferLength);

            // Connect microphone to analyser
            this.microphone = this.audioContext.createMediaStreamSource(stream);
            this.microphone.connect(this.analyser);

            this.isRunning = true;
            return true;

        } catch (error) {
            console.error('Error initializing audio:', error);
            return false;
        }
    }

    /**
     * Detect pitch from microphone input
     * @returns {number} Detected frequency in Hz (0 if no pitch detected)
     */
    detectPitch() {
        if (!this.isRunning || !this.analyser) {
            return 0;
        }

        // Get time-domain data from analyser
        this.analyser.getFloatTimeDomainData(this.dataArray);

        // Use autocorrelation to detect pitch
        const frequency = this.autoCorrelate(this.dataArray, this.sampleRate);

        // Filter out invalid frequencies
        // Oud range is approximately 65 Hz (C2) to 600 Hz (above C5)
        if (frequency > 50 && frequency < 1000) {
            return frequency;
        }

        return 0;
    }

    /**
     * Autocorrelation pitch detection algorithm
     * Based on: https://github.com/cwilso/PitchDetect
     * @param {Float32Array} buffer - Audio buffer
     * @param {number} sampleRate - Sample rate in Hz
     * @returns {number} Detected frequency in Hz
     */
    autoCorrelate(buffer, sampleRate) {
        // Detect whether buffer is mostly silent
        let sum = 0;
        for (let i = 0; i < buffer.length; i++) {
            sum += Math.abs(buffer[i]);
        }
        const avg = sum / buffer.length;

        // If signal is too quiet, return -1 (no pitch detected)
        if (avg < 0.01) {
            return -1;
        }

        // Perform autocorrelation
        const correlations = new Array(buffer.length);
        let maxCorrelation = 0;
        let maxCorrelationIndex = -1;

        // Start at a reasonable minimum frequency (around 50 Hz)
        // At 44100 Hz sample rate, 50 Hz period = 882 samples
        const minSamples = Math.floor(sampleRate / 1000); // 1000 Hz max
        const maxSamples = Math.floor(sampleRate / 50);   // 50 Hz min

        for (let lag = minSamples; lag < maxSamples; lag++) {
            let correlation = 0;
            for (let i = 0; i < buffer.length - lag; i++) {
                correlation += buffer[i] * buffer[i + lag];
            }
            correlations[lag] = correlation;

            if (correlation > maxCorrelation) {
                maxCorrelation = correlation;
                maxCorrelationIndex = lag;
            }
        }

        if (maxCorrelationIndex === -1) {
            return -1;
        }

        // Refine the period estimate using parabolic interpolation
        let shift = 0;
        if (maxCorrelationIndex > 0 && maxCorrelationIndex < correlations.length - 1) {
            const y1 = correlations[maxCorrelationIndex - 1];
            const y2 = correlations[maxCorrelationIndex];
            const y3 = correlations[maxCorrelationIndex + 1];
            shift = (y3 - y1) / (2 * (2 * y2 - y1 - y3));
        }

        const refinedPeriod = maxCorrelationIndex + shift;
        const frequency = sampleRate / refinedPeriod;

        return frequency;
    }

    /**
     * Get the current RMS (volume level) of the audio signal
     * @returns {number} RMS value (0-1)
     */
    getRMS() {
        if (!this.isRunning || !this.analyser) {
            return 0;
        }

        this.analyser.getFloatTimeDomainData(this.dataArray);

        let sum = 0;
        for (let i = 0; i < this.dataArray.length; i++) {
            sum += this.dataArray[i] * this.dataArray[i];
        }

        return Math.sqrt(sum / this.dataArray.length);
    }

    /**
     * Stop the audio processor and release microphone
     */
    stop() {
        this.isRunning = false;

        if (this.microphone) {
            this.microphone.disconnect();

            // Stop all tracks in the stream
            const stream = this.microphone.mediaStream;
            if (stream) {
                stream.getTracks().forEach(track => track.stop());
            }
        }

        if (this.audioContext) {
            this.audioContext.close();
        }

        this.audioContext = null;
        this.analyser = null;
        this.microphone = null;
    }

    /**
     * Check if audio processor is running
     * @returns {boolean} Running status
     */
    isActive() {
        return this.isRunning;
    }
}
