// Spoken voice-over through the browser's own speech engine.
// Prefers the natural/neural voices most browsers now ship.

let chosen: SpeechSynthesisVoice | null = null;

function score(v: SpeechSynthesisVoice) {
  let s = 0;
  if (/^en(-|_)?(PH)/i.test(v.lang)) s += 6;
  else if (/^en(-|_)?(US|GB|AU)/i.test(v.lang)) s += 4;
  else if (/^en/i.test(v.lang)) s += 2;
  else return -1;
  if (/natural|neural|online/i.test(v.name)) s += 8;
  if (/google/i.test(v.name)) s += 5;
  if (/samantha|ava|allison|jenny|aria|sonia|libby|michelle|emma|zira/i.test(v.name)) s += 3;
  if (/compact|espeak|robot/i.test(v.name)) s -= 6;
  return s;
}

export function voiceSupported() {
  return typeof window !== 'undefined' && 'speechSynthesis' in window;
}

export function pickVoice(): Promise<SpeechSynthesisVoice | null> {
  if (!voiceSupported()) return Promise.resolve(null);
  if (chosen) return Promise.resolve(chosen);
  return new Promise((resolve) => {
    const choose = () => {
      const voices = window.speechSynthesis.getVoices();
      if (!voices.length) return false;
      chosen = [...voices].sort((a, b) => score(b) - score(a))[0] ?? null;
      resolve(chosen);
      return true;
    };
    if (choose()) return;
    window.speechSynthesis.onvoiceschanged = () => choose();
    setTimeout(() => { if (!chosen) resolve(null); }, 1500);
  });
}

export function stopSpeaking() {
  if (voiceSupported()) window.speechSynthesis.cancel();
}

/**
 * Speak a line sentence by sentence (short natural pauses between them).
 * onWord fires on each word boundary so the character's mouth can move.
 * Resolves when done or cancelled.
 */
export async function speak(text: string, onWord?: () => void, signal?: AbortSignal, muted?: () => boolean): Promise<void> {
  if (!voiceSupported()) return;
  const stopped = () => !!signal?.aborted || !!muted?.();
  const voice = await pickVoice();
  const parts = text.match(/[^.!?]+[.!?]*/g)?.map((p) => p.trim()).filter(Boolean) ?? [text];
  for (const part of parts) {
    if (stopped()) return;
    await new Promise<void>((resolve) => {
      const u = new SpeechSynthesisUtterance(part);
      if (voice) u.voice = voice;
      u.lang = voice?.lang || 'en-US';
      // a touch slower and warmer than default; small variation per sentence
      u.rate = 0.96 + Math.random() * 0.06;
      u.pitch = 1.02 + Math.random() * 0.06;
      u.onboundary = () => onWord?.();
      u.onend = () => resolve();
      u.onerror = () => resolve();
      signal?.addEventListener('abort', () => resolve(), { once: true });
      // poll the mute switch so a click stops speech mid-sentence
      const t = setInterval(() => { if (stopped()) { clearInterval(t); window.speechSynthesis.cancel(); resolve(); } }, 100);
      u.addEventListener('end', () => clearInterval(t));
      u.addEventListener('error', () => clearInterval(t));
      window.speechSynthesis.speak(u);
    });
    if (stopped()) return;
    await new Promise((r) => setTimeout(r, 160 + Math.random() * 140));
  }
}
