import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, fireEvent, render } from "@testing-library/react";
import { RevealCelebration } from "./RevealCelebration";

describe("cinematic reveal playback", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.spyOn(HTMLMediaElement.prototype, "play").mockResolvedValue(undefined);
    vi.spyOn(HTMLMediaElement.prototype, "pause").mockImplementation(() => {});
  });
  afterEach(() => { cleanup(); vi.restoreAllMocks(); vi.useRealTimers(); });
  const props = () => ({ sequence: 1, reduced: false, src: "/test.mp4", poster: "/test.jpg", onComplete: vi.fn(), onUnavailable: vi.fn() });
  it("reveals exactly once when the film ends even if a late error follows", () => {
    const values = props();
    const { container } = render(<RevealCelebration {...values} />);
    const video = container.querySelector("video");
    if (!video) throw new Error("Missing video");
    fireEvent.ended(video); fireEvent.error(video);
    act(() => vi.advanceTimersByTime(15000));
    expect(values.onComplete).toHaveBeenCalledTimes(1);
  });
  it("restarts playback for the next reveal", () => {
    const values = props();
    const { container, rerender } = render(<RevealCelebration {...values} />);
    const video = container.querySelector("video");
    if (!video) throw new Error("Missing video");
    video.currentTime = 8;
    rerender(<RevealCelebration {...values} sequence={2} />);
    expect(video.currentTime).toBe(0);
    expect(HTMLMediaElement.prototype.play).toHaveBeenCalledTimes(2);
  });
  it("falls back once if playback stalls and cancels callbacks on close", () => {
    const values = props();
    const { unmount } = render(<RevealCelebration {...values} />);
    act(() => vi.advanceTimersByTime(15000));
    expect(values.onComplete).toHaveBeenCalledTimes(1);
    expect(values.onUnavailable).toHaveBeenCalledTimes(1);
    unmount();
    act(() => vi.advanceTimersByTime(15000));
    expect(values.onComplete).toHaveBeenCalledTimes(1);
  });
  it("does not start moving footage for reduced motion", () => {
    const values = props();
    render(<RevealCelebration {...values} reduced />);
    expect(HTMLMediaElement.prototype.play).not.toHaveBeenCalled();
    act(() => vi.advanceTimersByTime(15000));
    expect(values.onComplete).not.toHaveBeenCalled();
  });
});