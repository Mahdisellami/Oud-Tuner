# Oud Tuner

A professional web-based tuner application for the Oud, a traditional Arabic musical instrument. Features real-time pitch detection, multiple tuning presets, visual feedback, and reference tone playback.

## Features

- **Real-time Pitch Detection**: Accurate frequency detection using Web Audio API
- **Multiple Tuning Presets**: Support for Arabic, Turkish, Iraqi, and custom tunings
- **Visual Feedback**: Intuitive needle display with color-coded tuning indicators
- **Reference Tones**: Play reference tones for each string to tune by ear
- **Responsive Design**: Works seamlessly on desktop and mobile browsers

## Supported Tunings

### Arabic Tuning (Standard)
- String 1 (lowest): C2 (65.41 Hz)
- String 2: F2 (87.31 Hz)
- String 3: A2 (110.00 Hz)
- String 4: D3 (146.83 Hz)
- String 5: G3 (196.00 Hz)
- String 6 (highest): C4 (261.63 Hz)

### Turkish Tuning
- C#2 - F#2 - B2 - E3 - A3 - D4

### Iraqi Tuning
- F2 - A2 - D3 - G3 - C4 - F4

### Tunisian Tuning
- C2 - G2 - A2 - D3 - G3 - C4

### Custom Tuning
- Define your own tuning for each string

## How to Use

1. **Open the app**: Simply open `index.html` in a modern web browser
2. **Grant microphone access**: Allow the browser to access your microphone when prompted
3. **Select tuning**: Choose your preferred tuning preset from the dropdown
4. **Tune your Oud**:
   - Play a string on your Oud
   - Watch the needle and note display
   - Adjust the string tension until the needle is centered and shows green
5. **Use reference tones**: Click on a string number to hear the target pitch

## Browser Compatibility

- **Chrome/Edge**: Full support
- **Firefox**: Full support
- **Safari**: Requires HTTPS or localhost for microphone access
- **Mobile browsers**: Works on most modern mobile browsers

## Technical Details

- **Pitch Detection**: Autocorrelation algorithm for accurate frequency detection
- **Sample Rate**: 44100 Hz
- **Update Rate**: 60 FPS for smooth visual feedback
- **Frequency Range**: 65 Hz (C2) to 523 Hz (C5)
- **Accuracy**: ±1 cent tuning precision

## Running Locally

### Option 1: Simple Python Server
```bash
# Python 3
python -m http.server 8000

# Then open http://localhost:8000 in your browser
```

### Option 2: VS Code Live Server
1. Install the "Live Server" extension in VS Code
2. Right-click on `index.html` and select "Open with Live Server"

### Option 3: Direct File Access
Simply double-click `index.html` to open it in your default browser (microphone access may be restricted)

## Project Structure

```
Oud-Tuner/
├── index.html              # Main HTML file
├── css/
│   └── styles.css          # All styling
├── js/
│   ├── app.js              # Main application logic
│   ├── audioProcessor.js   # Audio capture and pitch detection
│   ├── tunings.js          # Tuning presets configuration
│   └── toneGenerator.js    # Reference tone playback
├── assets/                 # Images and icons (if needed)
└── README.md               # This file
```

## Future Enhancements

- Chromatic tuner mode for any instrument
- Auto-detection of which string is being tuned
- Tuning history and session recording
- Fine-tune reference pitch (A=440 Hz vs A=442 Hz)
- Save and share custom tuning presets
- Offline Progressive Web App (PWA) support
- Spectrum analyzer visualization

## Contributing

Contributions are welcome! Feel free to submit issues or pull requests.

## License

MIT License - feel free to use this for any purpose.

## Credits

Built with vanilla JavaScript and the Web Audio API. No external dependencies required.
