// Records the microphone and returns a mono 16-bit WAV file. WAV is plain and every voice provider accepts it, unlike
// the browser's own MediaRecorder formats. Audio is kept at 24 kHz: plenty for a voice, and about 3 MB a minute.

const TARGET_RATE = 24000

const WORKLET = `
class Tap extends AudioWorkletProcessor {
  process(inputs) {
    const ch = inputs[0] && inputs[0][0];
    if (ch) this.port.postMessage(ch.slice(0));
    return true;
  }
}
registerProcessor("wav-tap", Tap);
`

export class WavRecorder {
  private ctx: AudioContext | null = null
  private stream: MediaStream | null = null
  private node: AudioWorkletNode | null = null
  private chunks: Float32Array[] = []
  private samples = 0
  private startedAt = 0

  constructor(private onLevel?: (level: number) => void) {}

  async start(): Promise<void> {
    this.stream = await navigator.mediaDevices.getUserMedia({
      audio: { echoCancellation: false, noiseSuppression: true, autoGainControl: true, channelCount: 1 },
    })
    this.ctx = new AudioContext()
    const url = URL.createObjectURL(new Blob([WORKLET], { type: "application/javascript" }))
    await this.ctx.audioWorklet.addModule(url)
    URL.revokeObjectURL(url)
    const src = this.ctx.createMediaStreamSource(this.stream)
    this.node = new AudioWorkletNode(this.ctx, "wav-tap")
    this.node.port.onmessage = (ev) => {
      const input = ev.data as Float32Array
      this.chunks.push(input)
      this.samples += input.length
      let sum = 0
      for (let i = 0; i < input.length; i++) sum += input[i] * input[i]
      this.onLevel?.(Math.min(1, Math.sqrt(sum / input.length) * 5))
    }
    src.connect(this.node)
    this.startedAt = Date.now()
  }

  /** Seconds recorded so far. */
  get seconds(): number {
    return this.ctx ? this.samples / this.ctx.sampleRate : 0
  }

  /** Stops recording and returns the WAV and its length in seconds. */
  async stop(): Promise<{ blob: Blob; seconds: number }> {
    const rate = this.ctx?.sampleRate ?? TARGET_RATE
    this.node?.disconnect()
    this.stream?.getTracks().forEach((t) => t.stop())
    await this.ctx?.close().catch(() => {})
    const all = new Float32Array(this.samples)
    let offset = 0
    for (const c of this.chunks) {
      all.set(c, offset)
      offset += c.length
    }
    this.chunks = []
    const pcm = resample(all, rate, TARGET_RATE)
    return { blob: encodeWav(pcm, TARGET_RATE), seconds: pcm.length / TARGET_RATE }
  }

  cancel(): void {
    this.node?.disconnect()
    this.stream?.getTracks().forEach((t) => t.stop())
    void this.ctx?.close().catch(() => {})
    this.chunks = []
  }
}

function resample(input: Float32Array, from: number, to: number): Float32Array {
  if (from === to) return input
  const ratio = from / to
  const out = new Float32Array(Math.floor(input.length / ratio))
  for (let i = 0; i < out.length; i++) {
    // Average the source samples this output sample covers: a simple low-pass that avoids harsh aliasing.
    const start = Math.floor(i * ratio)
    const end = Math.min(input.length, Math.max(start + 1, Math.floor((i + 1) * ratio)))
    let acc = 0
    for (let j = start; j < end; j++) acc += input[j]
    out[i] = acc / (end - start)
  }
  return out
}

function encodeWav(samples: Float32Array, rate: number): Blob {
  const buffer = new ArrayBuffer(44 + samples.length * 2)
  const view = new DataView(buffer)
  const write = (offset: number, text: string) => {
    for (let i = 0; i < text.length; i++) view.setUint8(offset + i, text.charCodeAt(i))
  }
  write(0, "RIFF")
  view.setUint32(4, 36 + samples.length * 2, true)
  write(8, "WAVE")
  write(12, "fmt ")
  view.setUint32(16, 16, true)
  view.setUint16(20, 1, true) // PCM
  view.setUint16(22, 1, true) // mono
  view.setUint32(24, rate, true)
  view.setUint32(28, rate * 2, true)
  view.setUint16(32, 2, true)
  view.setUint16(34, 16, true)
  write(36, "data")
  view.setUint32(40, samples.length * 2, true)
  for (let i = 0; i < samples.length; i++) {
    const s = Math.max(-1, Math.min(1, samples[i]))
    view.setInt16(44 + i * 2, s < 0 ? s * 0x8000 : s * 0x7fff, true)
  }
  return new Blob([buffer], { type: "audio/wav" })
}

/** Length in seconds of an uploaded audio file, read by decoding it. */
export async function audioFileSeconds(file: Blob): Promise<number> {
  const ctx = new AudioContext()
  try {
    const decoded = await ctx.decodeAudioData(await file.arrayBuffer())
    return decoded.duration
  } finally {
    void ctx.close().catch(() => {})
  }
}
