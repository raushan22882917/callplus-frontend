// Browser side of a Flow Studio "Test Audio" call. Speaks the media stream protocol
// protocol to the realtime gateway (/ws/browser-test), so the call runs through the
// exact phone pipeline: Sarvam STT, the agent's real voice (TTS), barge-in and
// silence handling. Audio is 8 kHz mu-law in 20 ms frames, like a phone line.

export type VoiceEvent =
  | { type: "caption"; text: string; final: boolean }
  | { type: "turn"; heard: string; result: Record<string, unknown> }
  | { type: "turn-dropped" }
  | { type: "timing"; waitMs: number; replyMs: number; firstAudioMs: number }
  | { type: "filler" }
  | { type: "speaking"; speaking: boolean }
  | { type: "level"; level: number }
  | { type: "error"; message: string }
  | { type: "closed" };

const RATE = 8000;
const FRAME = 160; // 20 ms at 8 kHz

// G.711 mu-law
function linearToMulaw(sample: number): number {
  const BIAS = 0x84;
  const CLIP = 32635;
  let s = Math.max(-1, Math.min(1, sample)) * 32767;
  const sign = s < 0 ? 0x80 : 0;
  if (s < 0) s = -s;
  if (s > CLIP) s = CLIP;
  s += BIAS;
  let exponent = 7;
  for (let mask = 0x4000; (s & mask) === 0 && exponent > 0; exponent--, mask >>= 1);
  const mantissa = (s >> (exponent + 3)) & 0x0f;
  return ~(sign | (exponent << 4) | mantissa) & 0xff;
}
function mulawToLinear(u: number): number {
  u = ~u & 0xff;
  const sign = u & 0x80;
  const exponent = (u >> 4) & 0x07;
  const mantissa = u & 0x0f;
  let s = ((mantissa << 3) + 0x84) << exponent;
  s -= 0x84;
  return (sign ? -s : s) / 32768;
}
const toB64 = (bytes: Uint8Array) => {
  let bin = "";
  for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
  return btoa(bin);
};
const fromB64 = (b64: string) => Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));

// Captures raw mic samples off the audio thread.
const WORKLET = `
class Tap extends AudioWorkletProcessor {
  process(inputs) {
    const ch = inputs[0] && inputs[0][0];
    if (ch) this.port.postMessage(ch.slice(0));
    return true;
  }
}
registerProcessor("cb-tap", Tap);
`;

export class BrowserVoiceCall {
  private ws: WebSocket | null = null;
  private ctx: AudioContext | null = null;
  private stream: MediaStream | null = null;
  private node: AudioWorkletNode | null = null;
  private pending: number[] = [];
  private resamplePos = 0;
  private playhead = 0;
  private sources: AudioBufferSourceNode[] = [];
  private muted = false;
  private speakingTimer: ReturnType<typeof setTimeout> | null = null;
  private closed = false;

  constructor(private onEvent: (e: VoiceEvent) => void) {}

  async start(wsUrl: string) {
    // Ask for the mic first: if the user declines, nothing else starts.
    this.stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true, channelCount: 1 } });
    this.ctx = new AudioContext();
    const url = URL.createObjectURL(new Blob([WORKLET], { type: "application/javascript" }));
    await this.ctx.audioWorklet.addModule(url);
    URL.revokeObjectURL(url);
    const src = this.ctx.createMediaStreamSource(this.stream);
    this.node = new AudioWorkletNode(this.ctx, "cb-tap");
    src.connect(this.node);
    this.node.port.onmessage = (ev) => this.onMic(ev.data as Float32Array);

    this.ws = new WebSocket(wsUrl);
    await new Promise<void>((resolve, reject) => {
      this.ws!.onopen = () => resolve();
      this.ws!.onerror = () => reject(new Error("Couldn't reach the voice gateway."));
    });
    this.ws.onmessage = (ev) => this.onMessage(ev.data as string);
    this.ws.onclose = () => {
      if (!this.closed) this.onEvent({ type: "closed" });
      this.stop();
    };
    // Same opening message a phone carrier sends in the media stream protocol; the gateway takes the session from the URL.
    this.send({ event: "start", start: { streamSid: `MZbrowser${Date.now()}`, customParameters: {}, mediaFormat: { encoding: "audio/x-mulaw", sampleRate: RATE, channels: 1 } } });
  }

  setMuted(muted: boolean) {
    this.muted = muted;
  }

  stop() {
    if (this.closed) return;
    this.closed = true;
    try {
      this.send({ event: "stop", stop: {} });
    } catch {}
    this.ws?.close();
    this.sources.forEach((s) => s.stop());
    this.node?.disconnect();
    this.stream?.getTracks().forEach((t) => t.stop());
    this.ctx?.close().catch(() => {});
  }

  private send(msg: unknown) {
    if (this.ws?.readyState === WebSocket.OPEN) this.ws.send(JSON.stringify(msg));
  }

  // Downsample to 8 kHz (box filter per output sample), encode, send 20 ms frames.
  private onMic(input: Float32Array) {
    if (!this.ctx) return;
    const ratio = this.ctx.sampleRate / RATE;
    let sum = 0;
    for (let i = 0; i < input.length; i++) sum += input[i] * input[i];
    this.onEvent({ type: "level", level: Math.min(1, Math.sqrt(sum / input.length) * 4) });
    while (this.resamplePos < input.length) {
      const start = Math.floor(this.resamplePos);
      const end = Math.min(input.length, Math.floor(this.resamplePos + ratio));
      let acc = 0;
      for (let i = start; i < end; i++) acc += input[i];
      this.pending.push(this.muted ? 0 : acc / Math.max(1, end - start));
      this.resamplePos += ratio;
    }
    this.resamplePos -= input.length;
    while (this.pending.length >= FRAME) {
      const frame = this.pending.splice(0, FRAME);
      const bytes = new Uint8Array(FRAME);
      for (let i = 0; i < FRAME; i++) bytes[i] = linearToMulaw(frame[i]);
      this.send({ event: "media", media: { track: "inbound", payload: toB64(bytes) } });
    }
  }

  private onMessage(raw: string) {
    let m: { event: string; media?: { payload: string }; mark?: { name: string }; data?: Record<string, unknown> };
    try {
      m = JSON.parse(raw);
    } catch {
      return;
    }
    if (m.event === "media" && m.media) this.play(fromB64(m.media.payload));
    else if (m.event === "mark" && m.mark) {
      // The media stream protocol acks a mark once everything sent before it has played.
      const name = m.mark.name;
      const wait = Math.max(0, (this.playhead - (this.ctx?.currentTime || 0)) * 1000);
      setTimeout(() => this.send({ event: "mark", mark: { name } }), wait);
    } else if (m.event === "clear") this.clearPlayback();
    else if (m.event === "cb_transcript" && m.data) this.onEvent({ type: "caption", text: String(m.data.text || ""), final: !!m.data.final });
    else if (m.event === "cb_turn" && m.data) {
      const result = typeof m.data.result === "string" ? JSON.parse(m.data.result) : (m.data.result as Record<string, unknown>);
      this.onEvent({ type: "turn", heard: String(m.data.heard || ""), result: result || {} });
    } else if (m.event === "cb_turn_dropped") this.onEvent({ type: "turn-dropped" });
    else if (m.event === "cb_timing" && m.data)
      this.onEvent({ type: "timing", waitMs: Number(m.data.wait_ms) || 0, replyMs: Number(m.data.reply_ms) || 0, firstAudioMs: Number(m.data.first_audio_ms) || 0 });
    else if (m.event === "cb_filler") this.onEvent({ type: "filler" });
    else if (m.event === "cb_error" && m.data) this.onEvent({ type: "error", message: String(m.data.message || "Voice test error") });
  }

  private play(bytes: Uint8Array) {
    if (!this.ctx) return;
    const buf = this.ctx.createBuffer(1, bytes.length, RATE);
    const ch = buf.getChannelData(0);
    for (let i = 0; i < bytes.length; i++) ch[i] = mulawToLinear(bytes[i]);
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    src.connect(this.ctx.destination);
    const at = Math.max(this.ctx.currentTime + 0.02, this.playhead);
    src.start(at);
    this.playhead = at + buf.duration;
    this.sources.push(src);
    src.onended = () => (this.sources = this.sources.filter((s) => s !== src));
    this.onEvent({ type: "speaking", speaking: true });
    if (this.speakingTimer) clearTimeout(this.speakingTimer);
    this.speakingTimer = setTimeout(() => this.onEvent({ type: "speaking", speaking: false }), (this.playhead - this.ctx.currentTime) * 1000 + 150);
  }

  // Barge-in: the caller spoke over the agent.
  private clearPlayback() {
    this.sources.forEach((s) => {
      try {
        s.stop();
      } catch {}
    });
    this.sources = [];
    this.playhead = this.ctx?.currentTime || 0;
    this.onEvent({ type: "speaking", speaking: false });
  }
}
