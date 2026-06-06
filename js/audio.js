/**
 * DEFENCE ARSENAL - WEB AUDIO API SYNTHESIZER
 * Generates custom tactical military audio effects programmatically.
 */

class TacticalAudioController {
    constructor() {
        this.ctx = null;
        this.muted = true;
        this.masterVolume = null;
    }

    /**
     * Initializes the Web Audio Context. Must be called on first user gesture.
     */
    init() {
        if (this.ctx) return;
        
        try {
            const AudioContext = window.AudioContext || window.webkitAudioContext;
            this.ctx = new AudioContext();
            
            // Create Master Gain node for volume control
            this.masterVolume = this.ctx.createGain();
            this.masterVolume.gain.setValueAtTime(this.muted ? 0 : 0.2, this.ctx.currentTime);
            this.masterVolume.connect(this.ctx.destination);
            
            console.log("Tactical Audio Synthesizer Initialized.");
        } catch (e) {
            console.error("Web Audio API not supported on this platform.", e);
        }
    }

    /**
     * Toggle system audio mute status
     * @returns {boolean} True if muted, False if active
     */
    toggleMute() {
        this.init(); // Initialize on toggle click
        this.muted = !this.muted;
        
        if (this.ctx) {
            // Resume context if suspended (browser autoplay policy)
            if (this.ctx.state === 'suspended') {
                this.ctx.resume();
            }
            
            const targetVolume = this.muted ? 0 : 0.15;
            this.masterVolume.gain.setValueAtTime(targetVolume, this.ctx.currentTime);
        }
        
        return this.muted;
    }

    /**
     * Play a high-tech UI mouse click sound
     */
    playClick() {
        if (this.muted || !this.ctx) return;
        
        const osc = this.ctx.createOscillator();
        const gainNode = this.ctx.createGain();
        
        osc.connect(gainNode);
        gainNode.connect(this.masterVolume);
        
        // Short, high frequency sine click
        osc.type = 'sine';
        osc.frequency.setValueAtTime(1200, this.ctx.currentTime);
        osc.frequency.exponentialRampToValueAtTime(150, this.ctx.currentTime + 0.05);
        
        gainNode.gain.setValueAtTime(0.5, this.ctx.currentTime);
        gainNode.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + 0.05);
        
        osc.start(this.ctx.currentTime);
        osc.stop(this.ctx.currentTime + 0.06);
    }

    /**
     * Play a realistic military sonar radar ping
     */
    playPing() {
        if (this.muted || !this.ctx) return;

        const now = this.ctx.currentTime;
        const osc = this.ctx.createOscillator();
        const gainNode = this.ctx.createGain();
        
        osc.connect(gainNode);
        gainNode.connect(this.masterVolume);
        
        osc.type = 'sine';
        // Classic sonar frequency
        osc.frequency.setValueAtTime(880, now); 
        
        gainNode.gain.setValueAtTime(0.6, now);
        // Long exponential decay representing underwater echo
        gainNode.gain.exponentialRampToValueAtTime(0.001, now + 1.8);
        
        // Add a slight frequency drop for atmospheric depth
        osc.frequency.linearRampToValueAtTime(800, now + 0.5);
        
        osc.start(now);
        osc.stop(now + 2.0);
    }

    /**
     * Play a threat alert warning (DEFCON warning buzz)
     */
    playAlert() {
        if (this.muted || !this.ctx) return;

        const now = this.ctx.currentTime;
        
        // We create a dual square wave oscillator to synthesize a jarring warning tone
        const osc1 = this.ctx.createOscillator();
        const osc2 = this.ctx.createOscillator();
        const gainNode = this.ctx.createGain();
        
        osc1.connect(gainNode);
        osc2.connect(gainNode);
        gainNode.connect(this.masterVolume);
        
        osc1.type = 'sawtooth';
        osc1.frequency.setValueAtTime(320, now);
        
        osc2.type = 'square';
        osc2.frequency.setValueAtTime(325, now); // slightly detuned for chorus beating effect
        
        // Pulse the volume and pitch of the alert over 0.8 seconds
        gainNode.gain.setValueAtTime(0.3, now);
        gainNode.gain.setValueAtTime(0, now + 0.2);
        gainNode.gain.setValueAtTime(0.3, now + 0.3);
        gainNode.gain.setValueAtTime(0, now + 0.5);
        gainNode.gain.setValueAtTime(0.3, now + 0.6);
        gainNode.gain.exponentialRampToValueAtTime(0.001, now + 0.9);
        
        osc1.start(now);
        osc2.start(now);
        
        osc1.stop(now + 1.0);
        osc2.stop(now + 1.0);
    }

    /**
     * Play a radar satellite sweep audio effect
     */
    playScan() {
        if (this.muted || !this.ctx) return;

        const now = this.ctx.currentTime;
        const osc = this.ctx.createOscillator();
        const filter = this.ctx.createBiquadFilter();
        const gainNode = this.ctx.createGain();
        
        osc.connect(filter);
        filter.connect(gainNode);
        gainNode.connect(this.masterVolume);
        
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(100, now);
        osc.frequency.linearRampToValueAtTime(600, now + 0.8);
        
        filter.type = 'bandpass';
        filter.frequency.setValueAtTime(300, now);
        filter.frequency.linearRampToValueAtTime(1200, now + 0.8);
        filter.Q.setValueAtTime(5, now);
        
        gainNode.gain.setValueAtTime(0.25, now);
        gainNode.gain.linearRampToValueAtTime(0.5, now + 0.4);
        gainNode.gain.exponentialRampToValueAtTime(0.001, now + 0.85);
        
        osc.start(now);
        osc.stop(now + 0.9);
    }

    /**
     * Play a deep boot power hum
     */
    playBootHum() {
        if (this.muted || !this.ctx) return;

        const now = this.ctx.currentTime;
        const osc = this.ctx.createOscillator();
        const gainNode = this.ctx.createGain();
        
        osc.connect(gainNode);
        gainNode.connect(this.masterVolume);
        
        osc.type = 'sawtooth';
        // Deep power oscillator ramp
        osc.frequency.setValueAtTime(30, now);
        osc.frequency.exponentialRampToValueAtTime(80, now + 2.5);
        
        // Add a low-pass filter to make it warmer
        const filter = this.ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(120, now);
        
        osc.disconnect(gainNode);
        osc.connect(filter);
        filter.connect(gainNode);
        
        gainNode.gain.setValueAtTime(0.01, now);
        gainNode.gain.linearRampToValueAtTime(0.6, now + 1.5);
        gainNode.gain.exponentialRampToValueAtTime(0.001, now + 3.0);
        
        osc.start(now);
        osc.stop(now + 3.2);
    }
}

// Global single instance of audio controller
const TacticalAudio = new TacticalAudioController();
