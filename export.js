import * as MP4 from 'mp4-muxer'
import * as WebM from 'webm-muxer'

const fps = 24, seconds = 128, frames = fps * seconds
const micros = i => Math.round(i * 1e6 / fps)
const yieldTask = () => new Promise(r => setTimeout(r, 4))

export async function encodeFilm({canvas, draw, audio, onProgress, signal}) {
  const unsupported = new Error('当前浏览器无法编码影片，请用新版 Chrome 或 Edge 打开。')
  if (!globalThis.VideoEncoder || !globalThis.AudioEncoder) throw unsupported
  const {width, height} = canvas
  const sound = {sampleRate: 48000, numberOfChannels: 2}
  for (const mp4 of [true, false]) {
    signal?.throwIfAborted()
    const vc = {
      codec: mp4 ? (width>1920?'avc1.640033':'avc1.640028') : (width>1920?'vp09.00.51.08':'vp09.00.40.08'), width, height,
      framerate: fps, bitrate: width>1920 ? 53600000 : width >= 1920 ? 24900000 : 9500000,
      latencyMode: 'quality', ...(mp4 && {avc: {format: 'avc'}})
    }
    const ac = {...sound, codec: mp4 ? 'mp4a.40.2' : 'opus', bitrate: 192000}
    const supported = await Promise.all([VideoEncoder.isConfigSupported(vc), AudioEncoder.isConfigSupported(ac)])
    if (supported.some(result => !result.supported)) continue

    const format = mp4 ? MP4 : WebM, ext = mp4 ? 'mp4' : 'webm'
    const target = new format.ArrayBufferTarget()
    const block = mp4 ? 1024 : 960, samples = seconds * sound.sampleRate
    const mux = new format.Muxer({
      target, video: {codec: mp4 ? 'avc' : 'V_VP9', width, height, frameRate: fps},
      audio: {...sound, codec: mp4 ? 'aac' : 'A_OPUS'},
      ...(mp4 && {fastStart: {expectedVideoChunks: frames, expectedAudioChunks: samples / block}})
    })
    let failure, audioPackets = 0, written = 0
    const error = e => { failure = e }
    const video = new VideoEncoder({error, output(chunk, meta) {
      try { mux.addVideoChunk(chunk, meta); written++ } catch (e) { error(e) }
    }})
    const music = new AudioEncoder({error, output(chunk, meta) {
      // One fixed-size packet per AAC/Opus block. Start at zero even if the
      // encoder reports negative pre-roll and omit tail padding after 128 s.
      if (audioPackets >= samples / block) return
      const t = Math.round(audioPackets++ * block * 1e6 / sound.sampleRate)
      try { mux.addAudioChunk(chunk, meta, t) } catch (e) { error(e) }
    }})
    try {
      video.configure(vc)
      music.configure(ac)
      let sample = 0, lastYield = performance.now()
      onProgress(0)
      for (let i = 0; i < frames; i++) {
        while (video.encodeQueueSize > 8 || music.encodeQueueSize > 24 || performance.now() - lastYield > 19) {
          await yieldTask()
          lastYield = performance.now()
          signal?.throwIfAborted()
          if (failure) throw failure
        }
        signal?.throwIfAborted()
        if (failure) throw failure
        draw(i / fps)
        const frame = new VideoFrame(canvas, {timestamp: micros(i), duration: micros(i+1) - micros(i)})
        try { video.encode(frame, {keyFrame: i % (fps*2) === 0}) } finally { frame.close() }
        // Interleave the two tracks and never retain uncompressed frames.
        while (sample < (i+1)*sound.sampleRate/fps) {
          const data = new Float32Array(block*2)
          audio.copyFromChannel(data.subarray(0, block), 0, sample)
          audio.copyFromChannel(data.subarray(block), 1, sample)
          const pcm = new AudioData({...sound, format: 'f32-planar', data,
            numberOfFrames: block, timestamp: Math.round(sample*1e6/sound.sampleRate)})
          try { music.encode(pcm) } finally { pcm.close() }
          sample += block
        }
        if (i && i % 4 === 0) onProgress(i / frames)
      }
      await Promise.all([video.flush(), music.flush()])
      signal?.throwIfAborted()
      if (failure) throw failure
      if (written !== frames || !audioPackets) throw new Error('未能完整编码画面或声音。')
      mux.finalize()
      const blob = new Blob([target.buffer], {type: 'video/' + ext})
      onProgress(1)
      return {blob, ext}
    } catch (e) {
      if (!mp4 || !failure || written > 0 || signal?.aborted) throw e
    } finally {
      if (video.state !== 'closed') video.close()
      if (music.state !== 'closed') music.close()
    }
  }
  throw unsupported
}
