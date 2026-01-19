
export const speakAuthoritative = (text: string) => {
    // Cancel any current speech to ensure immediate command
    window.speechSynthesis.cancel();
  
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.rate = 1.1; // Speak slightly faster
    utterance.pitch = 0.9; // Lower pitch (more authoritative)
    utterance.volume = 1.0;
    
    // Voice selection logic
    const setVoice = () => {
        const voices = window.speechSynthesis.getVoices();
        // Prefer "Google US English" or "Microsoft Zira/David" or any English
        const preferredVoice = voices.find(v => 
            (v.name.includes('Google US English') || v.name.includes('Microsoft')) && 
            v.lang.startsWith('en')
        ) || voices.find(v => v.lang.startsWith('en'));

        if (preferredVoice) utterance.voice = preferredVoice;
    };

    if (window.speechSynthesis.getVoices().length > 0) {
        setVoice();
    } else {
        window.speechSynthesis.onvoiceschanged = setVoice;
    }
  
    window.speechSynthesis.speak(utterance);
};
