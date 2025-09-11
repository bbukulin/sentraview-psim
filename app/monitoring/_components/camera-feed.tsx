"use client"

import { useState, useEffect, useRef } from "react"
import { Card } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import { AlertCircle, RefreshCw, Maximize2, Minimize2, ChevronUp, ChevronDown, ChevronLeft, ChevronRight } from "lucide-react"
import { Button } from "@/components/ui/button"

import Hls from "hls.js"

interface CameraFeedProps {
  name: string
  location?: string | null
  streamUrl: string
  isActive?: boolean
  staticImageUrl?: string
  rtspWsUrl?: string
}

export function CameraFeed({ name, location, streamUrl, isActive = true, staticImageUrl, rtspWsUrl }: CameraFeedProps) {
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [retryCount, setRetryCount] = useState(0)
  const [isFullscreen, setIsFullscreen] = useState(false)
  const [useImage, setUseImage] = useState<boolean>(!!staticImageUrl)
  const videoRef = useRef<HTMLVideoElement>(null)
  const hlsRef = useRef<Hls | null>(null)
  const containerRef = useRef<HTMLDivElement>(null)
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const jsmpegPlayerRef = useRef<any>(null)

  // Ensure image mode clears loading/error
  useEffect(() => {
    if (useImage) {
      setIsLoading(false)
      setError(null)
    }
  }, [useImage, staticImageUrl])

  // HLS setup when not using RTSP canvas/image
  useEffect(() => {
    if (useImage || rtspWsUrl) {
      return
    }
    setIsLoading(true)
    setError(null)
    const video = videoRef.current
    if (!video) return

    // Clean up previous hls.js instance
    if (hlsRef.current) {
      hlsRef.current.destroy()
      hlsRef.current = null
    }

    // Check for native HLS support
    const canPlayNative = video.canPlayType('application/vnd.apple.mpegurl') !== ''
    if (canPlayNative) {
      video.src = streamUrl
      video.load()
    } else if (Hls.isSupported()) {
      const hls = new Hls()
      hlsRef.current = hls
      hls.loadSource(streamUrl)
      hls.attachMedia(video)
      hls.on(Hls.Events.MANIFEST_PARSED, () => {
        setIsLoading(false)
        setError(null)
        video.play().catch(() => {})
      })
      hls.on(Hls.Events.ERROR, () => {
        setIsLoading(false)
        setError("Failed to load camera feed (HLS.js error)")
      })
    } else {
      setIsLoading(false)
      setError("Stream format not supported on this browser")
    }

    const handleCanPlay = () => {
      setIsLoading(false)
      setError(null)
    }
    const handleError = (e: Event) => {
      setIsLoading(false)
      const videoError = (e.target as HTMLVideoElement).error
      let errorMessage = "Failed to load camera feed"
      if (videoError) {
        switch (videoError.code) {
          case MediaError.MEDIA_ERR_ABORTED:
            errorMessage = "Playback aborted"
            break
          case MediaError.MEDIA_ERR_NETWORK:
            errorMessage = "Network error - check your connection"
            break
          case MediaError.MEDIA_ERR_DECODE:
            errorMessage = "Stream decoding error"
            break
          case MediaError.MEDIA_ERR_SRC_NOT_SUPPORTED:
            errorMessage = "Stream format not supported"
            break
        }
      }
      setError(errorMessage)
    }
    video.addEventListener("canplay", handleCanPlay)
    video.addEventListener("error", handleError)
    return () => {
      video.removeEventListener("canplay", handleCanPlay)
      video.removeEventListener("error", handleError)
      if (hlsRef.current) {
        hlsRef.current.destroy()
        hlsRef.current = null
      }
    }
  }, [streamUrl, retryCount, useImage, rtspWsUrl])

  // RTSP via JSMpeg setup when rtspWsUrl is provided
  useEffect(() => {
    let isMounted = true
    if (!rtspWsUrl || useImage) {
      return
    }

    async function setupJSMpeg() {
      try {
        setIsLoading(true)
        setError(null)
        // Dynamically import to ensure client-only
        const mod: any = await import("jsmpeg")
        const JSMpegCtor: any = mod?.default ?? mod
        const canvas = canvasRef.current
        if (!canvas || !JSMpegCtor) {
          throw new Error("RTSP player not initialized")
        }

        // Clean up existing player if any
        if (jsmpegPlayerRef.current) {
          try { jsmpegPlayerRef.current.destroy && jsmpegPlayerRef.current.destroy() } catch {}
          jsmpegPlayerRef.current = null
        }

        const player = new JSMpegCtor.Player(rtspWsUrl, {
          canvas,
          autoplay: true,
          audio: false,
          videoBufferSize: 1024 * 1024,
          preserveDrawingBuffer: false,
          onVideoDecode: () => {
            if (!isMounted) return
            setIsLoading(false)
          },
        })
        jsmpegPlayerRef.current = player

        // Basic error handling: jsmpeg doesn't throw typical events; add a timeout
        const timeoutId = setTimeout(() => {
          if (isMounted && isLoading) {
            setIsLoading(false)
            setError("Failed to load camera feed (RTSP/JSMpeg)")
          }
        }, 10000)

        // Clear timeout when first frame rendered
        const clearIfReady = () => {
          clearTimeout(timeoutId)
        }
        ;(player as any).onPlay = clearIfReady
      } catch (e) {
        if (!isMounted) return
        setIsLoading(false)
        setError("Failed to initialize RTSP player")
      }
    }

    setupJSMpeg()

    return () => {
      isMounted = false
      if (jsmpegPlayerRef.current) {
        try { jsmpegPlayerRef.current.destroy && jsmpegPlayerRef.current.destroy() } catch {}
        jsmpegPlayerRef.current = null
      }
    }
  }, [rtspWsUrl, retryCount, useImage])

  const handleRetry = () => {
    setError(null)
    setIsLoading(true)
    setRetryCount(prev => prev + 1)
  }

  const toggleFullscreen = async () => {
    if (!containerRef.current) return

    try {
      if (!isFullscreen) {
        if (containerRef.current.requestFullscreen) {
          await containerRef.current.requestFullscreen()
        }
      } else {
        if (document.exitFullscreen) {
          await document.exitFullscreen()
        }
      }
    } catch (err) {
      console.error('Error toggling fullscreen:', err)
    }
  }

  useEffect(() => {
    const handleFullscreenChange = () => {
      setIsFullscreen(!!document.fullscreenElement)
    }

    document.addEventListener('fullscreenchange', handleFullscreenChange)
    return () => {
      document.removeEventListener('fullscreenchange', handleFullscreenChange)
    }
  }, [])

  const isRtspMode = !!rtspWsUrl && !useImage

  return (
    <Card 
      ref={containerRef}
      className="relative overflow-hidden aspect-video cursor-pointer"
      onClick={toggleFullscreen}
    >
      {isLoading && (
        <div className="absolute inset-0 flex items-center justify-center bg-muted">
          <Skeleton className="w-full h-full" />
        </div>
      )}
      {error && (
        <div className="absolute inset-0 flex flex-col items-center justify-center bg-muted/80 text-destructive">
          <AlertCircle className="w-8 h-8 mb-2" />
          <span className="text-sm font-medium mb-2">{error}</span>
          <Button 
            variant="outline" 
            size="sm" 
            onClick={(e) => {
              e.stopPropagation()
              handleRetry()
            }}
            className="flex items-center gap-2"
          >
            <RefreshCw className="w-4 h-4" />
            Retry
          </Button>
        </div>
      )}
      {useImage && staticImageUrl ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={staticImageUrl}
          alt={name}
          className="w-full h-full object-cover"
          onLoad={() => setIsLoading(false)}
          onError={() => {
            // If image fails to load, fall back to video/HLS/RTSP
            setUseImage(false)
            setRetryCount((prev) => prev + 1)
          }}
        />
      ) : isRtspMode ? (
        <canvas
          ref={canvasRef}
          className="w-full h-full object-cover"
        />
      ) : (
        <video
          ref={videoRef}
          className="w-full h-full object-cover"
          autoPlay
          muted
          playsInline
          controls={false}
        />
      )}
      {isFullscreen && (
        <div className="absolute top-4 left-4 flex flex-col items-center gap-1 bg-black/50 rounded-lg p-2">
          <Button
            variant="ghost"
            size="icon"
            className="text-white hover:text-white/80 hover:bg-white/10 h-8 w-8"
            onClick={(e) => e.stopPropagation()}
          >
            <ChevronUp className="w-4 h-4" />
          </Button>
          <div className="flex items-center gap-1">
            <Button
              variant="ghost"
              size="icon"
              className="text-white hover:text-white/80 hover:bg-white/10 h-8 w-8"
              onClick={(e) => e.stopPropagation()}
            >
              <ChevronLeft className="w-4 h-4" />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              className="text-white hover:text-white/80 hover:bg-white/10 h-8 w-8"
              onClick={(e) => e.stopPropagation()}
            >
              <ChevronRight className="w-4 h-4" />
            </Button>
          </div>
          <Button
            variant="ghost"
            size="icon"
            className="text-white hover:text-white/80 hover:bg-white/10 h-8 w-8"
            onClick={(e) => e.stopPropagation()}
          >
            <ChevronDown className="w-4 h-4" />
          </Button>
        </div>
      )}
      <div className="absolute bottom-0 left-0 right-0 p-2 bg-gradient-to-t from-black/60 to-transparent">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className={`w-2 h-2 rounded-full ${isActive ? "bg-green-500" : "bg-red-500"}`} />
            <div className="text-white text-sm font-medium">
              {name}
              {location && <span className="text-white/70 ml-1">({location})</span>}
            </div>
          </div>
          <Button
            variant="ghost"
            size="icon"
            className="text-white hover:text-white/80 hover:bg-white/10"
            onClick={(e) => {
              e.stopPropagation()
              toggleFullscreen()
            }}
          >
            {isFullscreen ? (
              <Minimize2 className="w-4 h-4" />
            ) : (
              <Maximize2 className="w-4 h-4" />
            )}
          </Button>
        </div>
      </div>
    </Card>
  )
} 