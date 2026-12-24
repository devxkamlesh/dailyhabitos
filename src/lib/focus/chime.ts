/** Three soft notes at the end of a timer, made by the browser, so there is no file to load. */

let audio: AudioContext | undefined

/** Browsers only allow sound after a tap, so this is called when a button of the timer is pressed. */
export function readyChime(): void {
  try {
    audio ??= new AudioContext()
    void audio.resume().catch(() => undefined)
  } catch {
    // No sound on this device.
  }
}

export function playChime(): void {
  readyChime()
  if (!audio) return
  for (const [i, pitch] of [523.25, 659.25, 783.99].entries()) {
    const start = audio.currentTime + i * 0.22
    const tone = audio.createOscillator()
    const volume = audio.createGain()
    tone.frequency.value = pitch
    volume.gain.setValueAtTime(0, start)
    volume.gain.linearRampToValueAtTime(0.25, start + 0.02)
    volume.gain.exponentialRampToValueAtTime(0.001, start + 0.9)
    tone.connect(volume).connect(audio.destination)
    tone.start(start)
    tone.stop(start + 1)
  }
}
