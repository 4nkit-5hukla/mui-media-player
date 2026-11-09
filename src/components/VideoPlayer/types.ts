import { ReactNode } from "react";
import { AspectRatio, BasePlayerProps } from "../../types/player";
import { PlaylistItem } from "../../types/playlist";

export interface VideoPlayerProps extends BasePlayerProps {
  /** Video poster / thumbnail image URL */
  poster?: string;
  /**
   * Aspect ratio of player: '16/9', '4/3', '1/1', '21/9', '9/16', or 'auto' to follow the
   * video's own dimensions once its metadata loads (16/9 until then)
   */
  aspectRatio?: AspectRatio;
  /**
   * Tallest the player may grow while inline, as a number of px or any CSS length
   * (default '85vh'). Tall videos shrink in width to fit instead of letterboxing.
   */
  maxHeight?: number | string;
  /** Callback when close button in top overlay is clicked */
  onClose?: () => void;
  /** Extra ReactNode buttons to show on top-right overlay */
  headerActions?: ReactNode;
  /** Extra ReactNode controls to show on bottom control bar */
  extraControls?: ReactNode;
  /**
   * Show a minimal control bar (seekbar, play/pause, mute, time, fullscreen) while the
   * player is inline; the full bar returns in fullscreen. Useful in tight spaces such as
   * chat bubbles or cards (default false)
   */
  compactControls?: boolean;
  /** Controls hide timeout in ms (default 2500) */
  hideControlsTimeout?: number;
  /** Custom playback speeds to show in speed menu */
  speedOptions?: number[];
  /** Optional playlist items if this player manages a playlist */
  playlist?: PlaylistItem[];
  /** Current index in playlist */
  playlistIndex?: number;
  /** Whether to show next/prev buttons when playlist is present */
  showPlaylistControls?: boolean;
  /** Callback when next track in playlist requested */
  onNext?: () => void;
  /** Callback when prev track in playlist requested */
  onPrev?: () => void;
  /** Whether to show a playlist drawer toggle button */
  onTogglePlaylistDrawer?: () => void;
}
