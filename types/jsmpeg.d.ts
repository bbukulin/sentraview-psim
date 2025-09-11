declare module 'jsmpeg' {
  export interface JSMpegPlayerOptions {
    canvas?: HTMLCanvasElement
    autoplay?: boolean
    audio?: boolean
    videoBufferSize?: number
    preserveDrawingBuffer?: boolean
    onVideoDecode?: () => void
  }

  export class Player {
    constructor(url: string, options?: JSMpegPlayerOptions)
    destroy(): void
    play(): void
    pause(): void
  }

  const JSMpeg: {
    Player: typeof Player
  }

  export default JSMpeg
}
