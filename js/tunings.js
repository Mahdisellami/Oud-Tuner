/**
 * Tuning Presets Configuration
 * Contains tuning definitions and note/frequency conversion functions
 */

// Note names in chromatic scale
const NOTE_NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];

// Tuning presets for different Oud tuning systems
const TUNING_PRESETS = {
    arabic: {
        name: 'Arabic',
        notes: ['C2', 'F2', 'A2', 'D3', 'G3', 'C4'],
        description: 'Standard Arabic Oud tuning'
    },
    turkish: {
        name: 'Turkish',
        notes: ['C#2', 'F#2', 'B2', 'E3', 'A3', 'D4'],
        description: 'Turkish Oud tuning'
    },
    iraqi: {
        name: 'Iraqi',
        notes: ['F2', 'A2', 'D3', 'G3', 'C4', 'F4'],
        description: 'Iraqi Oud tuning'
    },
    tunisian: {
        name: 'Tunisian',
        notes: ['C2', 'G2', 'A2', 'D3', 'G3', 'C4'],
        description: 'Tunisian Oud tuning'
    }
};

/**
 * Convert a note name (e.g., "A4") to frequency in Hz
 * @param {string} noteName - Note name with octave (e.g., "A4", "C#3")
 * @returns {number} Frequency in Hz
 */
function noteToFrequency(noteName) {
    // Parse note name and octave
    const match = noteName.match(/^([A-G]#?)(\d+)$/);
    if (!match) {
        console.error('Invalid note name:', noteName);
        return 0;
    }

    const note = match[1];
    const octave = parseInt(match[2]);

    // Find note index in chromatic scale (C = 0, C# = 1, etc.)
    const noteIndex = NOTE_NAMES.indexOf(note);
    if (noteIndex === -1) {
        console.error('Invalid note:', note);
        return 0;
    }

    // Calculate MIDI note number (A4 = 69, middle C = C4 = 60)
    const midiNote = (octave + 1) * 12 + noteIndex;

    // Convert MIDI note to frequency using A4 = 440 Hz as reference
    // Formula: f = 440 * 2^((n-69)/12) where n is MIDI note number
    const frequency = 440 * Math.pow(2, (midiNote - 69) / 12);

    return frequency;
}

/**
 * Convert a frequency (Hz) to the nearest note name
 * @param {number} frequency - Frequency in Hz
 * @returns {object} Object with note name, octave, and cents offset
 */
function frequencyToNote(frequency) {
    if (frequency <= 0) {
        return { note: '', octave: 0, cents: 0, fullNote: '' };
    }

    // Convert frequency to MIDI note number
    const midiNote = 69 + 12 * Math.log2(frequency / 440);
    const roundedMidi = Math.round(midiNote);

    // Get note name and octave
    const noteIndex = roundedMidi % 12;
    const octave = Math.floor(roundedMidi / 12) - 1;
    const note = NOTE_NAMES[noteIndex];

    // Calculate cents offset from the nearest note
    // 100 cents = 1 semitone
    const cents = Math.round((midiNote - roundedMidi) * 100);

    return {
        note: note,
        octave: octave,
        cents: cents,
        fullNote: `${note}${octave}`
    };
}

/**
 * Find the closest string in the current tuning to a given frequency
 * @param {number} frequency - Detected frequency in Hz
 * @param {string} tuningName - Name of the tuning preset
 * @returns {object} Object with string index, target note, and cents offset
 */
function findClosestString(frequency, tuningName) {
    const tuning = TUNING_PRESETS[tuningName];
    if (!tuning) {
        console.error('Invalid tuning name:', tuningName);
        return null;
    }

    let closestString = 0;
    let minDifference = Infinity;

    // Check each string to find the closest match
    tuning.notes.forEach((noteName, index) => {
        const targetFreq = noteToFrequency(noteName);
        const difference = Math.abs(frequency - targetFreq);

        if (difference < minDifference) {
            minDifference = difference;
            closestString = index;
        }
    });

    const targetNote = tuning.notes[closestString];
    const targetFreq = noteToFrequency(targetNote);

    // Calculate cents offset from target
    // Formula: cents = 1200 * log2(f1/f2)
    const cents = Math.round(1200 * Math.log2(frequency / targetFreq));

    return {
        stringIndex: closestString,
        targetNote: targetNote,
        targetFrequency: targetFreq,
        cents: cents
    };
}

/**
 * Get all notes for a specific tuning
 * @param {string} tuningName - Name of the tuning preset
 * @returns {array} Array of note names
 */
function getTuningNotes(tuningName) {
    const tuning = TUNING_PRESETS[tuningName];
    return tuning ? tuning.notes : [];
}

/**
 * Get frequency for a specific string in a tuning
 * @param {string} tuningName - Name of the tuning preset
 * @param {number} stringIndex - String index (0-5)
 * @returns {number} Frequency in Hz
 */
function getStringFrequency(tuningName, stringIndex) {
    const notes = getTuningNotes(tuningName);
    if (stringIndex < 0 || stringIndex >= notes.length) {
        console.error('Invalid string index:', stringIndex);
        return 0;
    }
    return noteToFrequency(notes[stringIndex]);
}
