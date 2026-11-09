import { FC, SyntheticEvent, useEffect, useState } from "react";
import {
  Box,
  CircularProgress,
  IconButton,
  Tooltip,
  Typography,
  Button,
} from "@mui/material";
import {
  CloseRounded,
  PlayArrowRounded,
  ErrorOutlineRounded,
  RefreshRounded,
} from "@mui/icons-material";

import { useMediaController } from "../../hooks/useMediaController";
import { useKeyboardShortcuts } from "../../hooks/useKeyboardShortcuts";
import { usePlaylistContext } from "../../context/PlaylistContext";
import { extractYouTubeId, buildYouTubeEmbedUrl } from "../../utils/mediaDetection";
import { VideoPlayerProps } from "./types";
import { VideoControls } from "./VideoControls";
import { VideoSubtitles } from "./VideoSubtitles";
import {
  VideoContainer,
  VideoElement,
  TopOverlay,
  VideoTitle,
  CenterOverlay,
  CenterPlayButton,
} from "./styled";

// "9/16" → 0.5625, "1.5" → 1.5; anything else (e.g. "auto") → null
const parseAspectRatio = (value: string): number | null => {
  const [w, h = "1"] = value.split("/").map((part) => part.trim());
  const ratio = Number(w) / Number(h);
  return Number.isFinite(ratio) && ratio > 0 ? ratio : null;
};

export const VideoPlayer: FC<VideoPlayerProps> = ({
  src,
  poster,
  title,
  subtitle,
  autoPlay = false,
  loop = false,
  muted = false,
  defaultVolume = 1,
  defaultPlaybackRate = 1,
  aspectRatio = "16/9",
  maxHeight = "85vh",
  preload = "metadata",
  playsInline = true,
  crossOrigin,
  accentColor,
  subtitles,
  activeSubtitleId: controlledSubtitleId,
  onSubtitleChange,
  audioTracks,
  activeAudioTrackId: controlledAudioTrackId,
  onAudioTrackChange,
  sx,
  className,
  style,
  onPlay,
  onPause,
  onEnded,
  onTimeUpdate,
  onDurationChange,
  onVolumeChange,
  onPlaybackRateChange,
  onError,
  onClose,
  headerActions,
  extraControls,
  disableKeyboard = false,
  disablePiP = false,
  disableFullscreen = false,
  compactControls = false,
  hideControlsTimeout = 2500,
  speedOptions,
  playlist: explicitPlaylist,
  showPlaylistControls,
  onNext: explicitOnNext,
  onPrev: explicitOnPrev,
  onTogglePlaylistDrawer,
}) => {
  const playlistCtx = usePlaylistContext();
  const activePlaylist = explicitPlaylist || playlistCtx?.items;
  const hasPlaylist = Boolean(activePlaylist && activePlaylist.length > 0);

  const nextTrack = explicitOnNext || playlistCtx?.next;
  const prevTrack = explicitOnPrev || playlistCtx?.prev;
  const hasNext = playlistCtx ? playlistCtx.hasNext : false;
  const hasPrev = playlistCtx ? playlistCtx.hasPrev : false;

  // Subtitles state
  const defaultSubId = subtitles?.find((s) => s.default)?.id || null;
  const [internalSubtitleId, setInternalSubtitleId] = useState<string | null>(defaultSubId);
  const activeSubtitleId = controlledSubtitleId !== undefined ? controlledSubtitleId : internalSubtitleId;

  const handleSubtitleChange = (subId: string | null) => {
    setInternalSubtitleId(subId);
    if (onSubtitleChange) {
      onSubtitleChange(subId);
    }
  };

  // Audio track switching state
  const defaultAudioId =
    audioTracks?.find((t) => t.default)?.id || (audioTracks && audioTracks.length > 0 ? audioTracks[0].id : null);
  const [internalAudioTrackId, setInternalAudioTrackId] = useState<string | null>(defaultAudioId);
  const activeAudioTrackId = controlledAudioTrackId !== undefined ? controlledAudioTrackId : internalAudioTrackId;

  const handleAudioTrackChange = (trackId: string) => {
    setInternalAudioTrackId(trackId);
    if (onAudioTrackChange) {
      onAudioTrackChange(trackId);
    }
    // If audio track has a different source file, switch video/audio source
    const selectedTrack = audioTracks?.find((t) => t.id === trackId);
    if (selectedTrack?.src && mediaRef.current && selectedTrack.src !== mediaRef.current.src) {
      const currentPos = mediaRef.current.currentTime;
      const wasPlaying = !mediaRef.current.paused;
      mediaRef.current.src = selectedTrack.src;
      mediaRef.current.currentTime = currentPos;
      if (wasPlaying) {
        mediaRef.current.play().catch(() => {});
      }
    }
  };

  const controller = useMediaController<HTMLVideoElement>({
    autoPlay,
    muted,
    defaultVolume,
    defaultPlaybackRate,
    hideControlsTimeout,
    onPlay,
    onPause,
    onEnded: () => {
      onEnded?.();
      // If repeatMode is 'one', re-play track; if playlist has next, advance
      if (playlistCtx?.repeatMode === "one") {
        controller.restart();
      } else if (hasPlaylist && nextTrack) {
        nextTrack();
      }
    },
    onTimeUpdate,
    onDurationChange,
    onVolumeChange,
    onPlaybackRateChange,
    onError,
  });

  const {
    mediaRef,
    containerRef,
    state,
    isControlsVisible,
    showControls,
    togglePlay,
    skip,
    restart,
    toggleMute,
    setVolume,
    setPlaybackRate,
    toggleFullscreen,
    togglePiP,
    handleSeekChange,
    handleSeekCommitted,
    handleVolumeChange,
    mediaEventHandlers,
  } = controller;

  // Keyboard navigation
  const { handleKeyDown } = useKeyboardShortcuts({
    disabled: disableKeyboard,
    onTogglePlay: togglePlay,
    onToggleFullscreen: toggleFullscreen,
    onToggleMute: toggleMute,
    onTogglePiP: togglePiP,
    onSkip: skip,
    onRestart: restart,
    onVolumeChange: (delta) => setVolume(state.volume + delta),
  });

  // Check if src is YouTube
  const youtubeId = extractYouTubeId(src);

  // 'auto' follows the video's own width / height, read once its metadata loads
  const [intrinsicRatio, setIntrinsicRatio] = useState<number | null>(null);
  const handleLoadedMetadata = (e: SyntheticEvent<HTMLVideoElement>) => {
    const { videoWidth, videoHeight } = e.currentTarget;
    setIntrinsicRatio(videoWidth > 0 && videoHeight > 0 ? videoWidth / videoHeight : null);
    mediaEventHandlers.onLoadedMetadata(e);
  };
  const isAutoRatio = aspectRatio === "auto";
  const resolvedAspectRatio = isAutoRatio ? (intrinsicRatio ? String(intrinsicRatio) : "16/9") : aspectRatio;
  const ratio = isAutoRatio ? intrinsicRatio : parseAspectRatio(aspectRatio);
  const resolvedMaxHeight = typeof maxHeight === "number" ? `${maxHeight}px` : maxHeight;

  // When src changes, reload video
  useEffect(() => {
    setIntrinsicRatio(null);
    if (mediaRef.current && !youtubeId) {
      mediaRef.current.load();
    }
  }, [src, youtubeId, mediaRef]);

  if (youtubeId) {
    return (
      <VideoContainer
        ref={containerRef}
        aspectRatio={isAutoRatio ? "16/9" : aspectRatio}
        ratio={isAutoRatio ? 16 / 9 : ratio}
        maxHeight={resolvedMaxHeight}
        isFullscreen={state.isFullscreen}
        sx={sx}
        className={className}
        style={style}
      >
        {onClose && (
          <Box sx={{ position: "absolute", top: 12, right: 12, zIndex: 12 }}>
            <Tooltip title="Close">
              <IconButton
                size="small"
                onClick={onClose}
                aria-label="close video"
                sx={{
                  backgroundColor: "rgba(0,0,0,0.6)",
                  color: "#ffffff",
                  "&:hover": { backgroundColor: "rgba(0,0,0,0.85)" },
                }}
              >
                <CloseRounded fontSize="small" />
              </IconButton>
            </Tooltip>
          </Box>
        )}
        <iframe
          width="100%"
          height="100%"
          src={buildYouTubeEmbedUrl(youtubeId, autoPlay, muted)}
          title={title || "YouTube Video"}
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
          allowFullScreen
          style={{ border: 0 }}
        />
      </VideoContainer>
    );
  }

  return (
    <VideoContainer
      tabIndex={0}
      role="region"
      aria-label="Video Player"
      ref={containerRef}
      aspectRatio={resolvedAspectRatio}
      ratio={ratio}
      maxHeight={resolvedMaxHeight}
      isFullscreen={state.isFullscreen}
      onKeyDown={handleKeyDown}
      onMouseMove={showControls}
      onMouseLeave={() => state.isPlaying && showControls()}
      sx={sx}
      className={className}
      style={style}
    >
      {/* HTML5 Video Element */}
      <VideoElement
        ref={mediaRef}
        src={src}
        poster={poster}
        loop={loop}
        playsInline={playsInline}
        preload={preload}
        crossOrigin={crossOrigin}
        onClick={togglePlay}
        onDoubleClick={toggleFullscreen}
        {...mediaEventHandlers}
        onLoadedMetadata={handleLoadedMetadata}
      >
        {/* Render native track elements if src provided */}
        {subtitles?.map((sub) =>
          sub.src ? (
            <track
              key={sub.id}
              kind="subtitles"
              label={sub.label}
              src={sub.src}
              srcLang={sub.language}
              default={sub.id === activeSubtitleId}
            />
          ) : null
        )}
      </VideoElement>

      {/* Styled High-Contrast Subtitle Overlay */}
      <VideoSubtitles
        subtitles={subtitles}
        activeSubtitleId={activeSubtitleId}
        currentTime={state.currentTime}
        controlsVisible={isControlsVisible}
      />

      {/* Top Header Overlay */}
      <TopOverlay visible={isControlsVisible}>
        <Box sx={{ display: "flex", flexDirection: "column", minWidth: 0 }}>
          {title && <VideoTitle>{title}</VideoTitle>}
          {subtitle && (
            <Typography
              variant="caption"
              sx={{ color: "rgba(255,255,255,0.7)", fontSize: "0.75rem" }}
            >
              {subtitle}
            </Typography>
          )}
        </Box>

        <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
          {headerActions}

          {onClose && (
            <Tooltip title="Close" slotProps={{ popper: { container: containerRef.current } }}>
              <IconButton
                size="small"
                onClick={onClose}
                aria-label="close video"
                sx={{
                  color: "#ffffff",
                  backgroundColor: "rgba(255,255,255,0.1)",
                  "&:hover": { backgroundColor: "rgba(255,255,255,0.25)" },
                }}
              >
                <CloseRounded fontSize="small" />
              </IconButton>
            </Tooltip>
          )}
        </Box>
      </TopOverlay>

      {/* Center Action Overlay (Buffering spinner / Play button) */}
      <CenterOverlay>
        {state.isBuffering ? (
          <CircularProgress size={56} sx={{ color: "primary.main" }} />
        ) : !state.isPlaying && !state.error ? (
          <CenterPlayButton
            onClick={togglePlay}
            aria-label="play video"
            accentColor={accentColor}
          >
            <PlayArrowRounded sx={{ fontSize: 40 }} />
          </CenterPlayButton>
        ) : null}
      </CenterOverlay>

      {/* Error Fallback Overlay */}
      {state.error && (
        <Box
          sx={{
            position: "absolute",
            inset: 0,
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            backgroundColor: "rgba(10, 10, 12, 0.92)",
            p: 3,
            zIndex: 15,
            textAlign: "center",
          }}
        >
          <ErrorOutlineRounded sx={{ fontSize: 48, color: "error.main", mb: 1 }} />
          <Typography variant="h6" sx={{ color: "#ffffff", fontWeight: 600 }}>
            Unable to Play Video
          </Typography>
          <Typography
            variant="body2"
            sx={{ color: "rgba(255,255,255,0.7)", maxWidth: 380, mt: 0.5, mb: 2 }}
          >
            {state.error.message}
          </Typography>
          <Button
            variant="outlined"
            color="inherit"
            size="small"
            startIcon={<RefreshRounded />}
            onClick={() => {
              if (mediaRef.current) {
                mediaRef.current.load();
                controller.play();
              }
            }}
            sx={{ borderColor: "rgba(255,255,255,0.3)" }}
          >
            Retry Playback
          </Button>
        </Box>
      )}

      {/* Bottom Controls Bar */}
      <VideoControls
        state={state}
        visible={isControlsVisible}
        containerEl={containerRef.current}
        speedOptions={speedOptions}
        accentColor={accentColor}
        disablePiP={disablePiP}
        disableFullscreen={disableFullscreen}
        compact={compactControls && !state.isFullscreen}
        hasNext={hasNext}
        hasPrev={hasPrev}
        showPlaylistControls={showPlaylistControls || hasPlaylist}
        subtitles={subtitles}
        activeSubtitleId={activeSubtitleId}
        onSubtitleChange={handleSubtitleChange}
        audioTracks={audioTracks}
        activeAudioTrackId={activeAudioTrackId}
        onAudioTrackChange={handleAudioTrackChange}
        onTogglePlay={togglePlay}
        onRestart={restart}
        onSkip={skip}
        onSeekChange={handleSeekChange}
        onSeekCommitted={handleSeekCommitted}
        onVolumeChange={handleVolumeChange}
        onToggleMute={toggleMute}
        onSpeedSelect={setPlaybackRate}
        onToggleFullscreen={toggleFullscreen}
        onTogglePiP={togglePiP}
        onNext={nextTrack}
        onPrev={prevTrack}
        onTogglePlaylistDrawer={onTogglePlaylistDrawer}
        extraControls={extraControls}
      />
    </VideoContainer>
  );
};
