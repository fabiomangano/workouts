import { describe, expect, it } from "vitest";
import { getYouTubeEmbedUrl, isYouTubeShort } from "../video";

const id = "9rckBLbVe8c";

describe("YouTube embed URLs", () => {
  it.each([
    `https://youtube.com/watch?v=${id}&t=20`,
    `https://www.youtube.com/shorts/${id}?si=example`,
    `https://youtu.be/${id}?t=20`,
    `https://youtube.com/embed/${id}`,
    `https://www.youtube-nocookie.com/embed/${id}`,
  ])("normalizes %s to a privacy-enhanced embed", (url) => {
    expect(getYouTubeEmbedUrl(url)).toBe(`https://www.youtube-nocookie.com/embed/${id}`);
  });

  it.each([
    `https://youtube.com.evil.test/watch?v=${id}`,
    `https://evil.test/youtube.com/shorts/${id}`,
    `ftp://youtube.com/watch?v=${id}`,
    `https://user@youtube.com:8443/embed/${id}`,
    `https://youtu.be/${id}/extra`,
    `https://youtube.com/embed/${id}/extra`,
    "https://youtube.com/watch?v=short",
    "https://youtube.com/shorts/1234567890!",
    "not a URL",
  ])("rejects %s", (url) => {
    expect(getYouTubeEmbedUrl(url)).toBeNull();
    expect(isYouTubeShort(url)).toBe(false);
  });

  it("detects the vertical Shorts layout only for valid Shorts links", () => {
    expect(isYouTubeShort(`https://www.youtube.com/shorts/${id}`)).toBe(true);
    expect(isYouTubeShort(`https://youtube.com/watch?v=${id}`)).toBe(false);
  });
});
