import { describe, it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { VideoPlayer } from "../components/VideoPlayer";
import { AudioPlayer } from "../components/AudioPlayer";
import { MediaPlayer } from "../components/MediaPlayer";
import { MediaBar } from "../components/MediaBar";
import { MediaCenter } from "../components/MediaCenter";
import { PlaylistProvider } from "../context/PlaylistContext";

describe("Components Rendering", () => {
  it("renders VideoPlayer with title and controls", () => {
    render(
      <VideoPlayer
        src="https://example.com/test.mp4"
        title="Test Movie"
        subtitle="Test Director"
      />
    );

    expect(screen.getByText("Test Movie")).toBeInTheDocument();
    expect(screen.getByText("Test Director")).toBeInTheDocument();
    expect(screen.getByRole("region", { name: "Video Player" })).toBeInTheDocument();
  });

  it("renders AudioPlayer with card variant", () => {
    render(
      <AudioPlayer
        src="https://example.com/song.mp3"
        title="Lofi Track"
        artist="DJ Chill"
        variant="card"
      />
    );

    expect(screen.getByText("Lofi Track")).toBeInTheDocument();
    expect(screen.getByText("DJ Chill")).toBeInTheDocument();
    expect(screen.getByRole("region", { name: "Audio Player Card" })).toBeInTheDocument();
  });

  it("renders AudioPlayer with compact variant", () => {
    render(
      <AudioPlayer
        src="https://example.com/song.mp3"
        title="Compact Track"
        variant="compact"
      />
    );

    expect(screen.getByText("Compact Track")).toBeInTheDocument();
    expect(screen.getByRole("region", { name: "Compact Audio Player" })).toBeInTheDocument();
  });

  it("renders MediaPlayer and auto-detects audio format", () => {
    render(
      <MediaPlayer
        src="https://example.com/audio.mp3"
        title="Auto Detected Audio"
        artist="Artist Name"
      />
    );

    expect(screen.getByText("Auto Detected Audio")).toBeInTheDocument();
    expect(screen.getByRole("region", { name: "Audio Player Card" })).toBeInTheDocument();
  });

  it("renders MediaPlayer and auto-detects video format", () => {
    render(
      <MediaPlayer
        src="https://example.com/video.mp4"
        title="Auto Detected Video"
      />
    );

    expect(screen.getByText("Auto Detected Video")).toBeInTheDocument();
    expect(screen.getByRole("region", { name: "Video Player" })).toBeInTheDocument();
  });

  it("renders MediaBar component", () => {
    render(
      <PlaylistProvider>
        <MediaBar
          src="https://example.com/song.mp3"
          title="Floating Bar Track"
          artist="Floating Artist"
          position="bottom"
        />
      </PlaylistProvider>
    );

    expect(screen.getByText("Floating Bar Track")).toBeInTheDocument();
    expect(screen.getByRole("region", { name: "Media Bar" })).toBeInTheDocument();
  });

  it("renders MediaCenter in embedded mode", () => {
    render(
      <MediaCenter
        mode="embedded"
        title="Embedded Studio"
        playlist={[
          { id: "1", title: "Item 1", src: "https://example.com/item1.mp3", type: "audio" },
        ]}
      />
    );

    expect(screen.getByText("Embedded Studio")).toBeInTheDocument();
    expect(screen.getAllByText("Item 1").length).toBeGreaterThan(0);
  });
});

describe("VideoPlayer menus", () => {
  it("styles the speed menu without passing style keys to the DOM", () => {
    const consoleError = vi.spyOn(console, "error").mockImplementation(() => {});
    render(<VideoPlayer src="https://example.com/test.mp4" title="Test Movie" />);

    fireEvent.click(screen.getByRole("button", { name: "playback speed" }));

    expect(screen.getByRole("menu")).toBeInTheDocument();
    expect(consoleError.mock.calls.flat().join(" ")).not.toContain("React does not recognize");
    consoleError.mockRestore();
  });
});

describe("VideoPlayer compact controls", () => {
  it("shows only the essential controls while inline", () => {
    render(<VideoPlayer src="https://example.com/test.mp4" compactControls />);

    expect(screen.getByRole("button", { name: "play" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "mute" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "toggle fullscreen" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "restart" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "rewind 10 seconds" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "forward 10 seconds" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "playback speed" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "picture in picture" })).not.toBeInTheDocument();
    expect(screen.queryByRole("slider", { name: "volume" })).not.toBeInTheDocument();
  });

  it("keeps the full control bar by default", () => {
    render(<VideoPlayer src="https://example.com/test.mp4" />);

    expect(screen.getByRole("button", { name: "restart" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "playback speed" })).toBeInTheDocument();
    expect(screen.getByRole("slider", { name: "volume" })).toBeInTheDocument();
  });
});

describe("VideoPlayer aspect ratio", () => {
  it("follows the video's own dimensions with aspectRatio='auto' and caps the height", () => {
    const { container } = render(
      <VideoPlayer src="https://example.com/reel.mp4" aspectRatio="auto" maxHeight={360} />
    );
    const video = container.querySelector("video") as HTMLVideoElement;
    Object.defineProperty(video, "videoWidth", { value: 720 });
    Object.defineProperty(video, "videoHeight", { value: 1280 });

    fireEvent.loadedMetadata(video);

    const player = screen.getByRole("region", { name: "Video Player" });
    expect(getComputedStyle(player).aspectRatio).toBe("0.5625");
    expect(getComputedStyle(player).width).toBe("min(100%, 202.5px)");
  });
});
