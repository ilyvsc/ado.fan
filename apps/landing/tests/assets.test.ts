import { expect, test } from "bun:test";

import { assetUrl, isWebUrl, webOrigin } from "../src/shared/lib/assets";

test("assetUrl", () => {
  expect(assetUrl("songs/zero")).toBe("https://r2.ado.fan/songs/zero.webp");
  expect(assetUrl("/songs/zero")).toBe("https://r2.ado.fan/songs/zero.webp");
  expect(assetUrl("")).toBe("");
});

test("assetUrl returns absolute http urls unchanged", () => {
  for (const url of [
    "https://i.scdn.co/image/ab67616d0000b2730f7bef8299e3738350d6846e",
    "http://example.com/artwork.jpg",
    "https://r2.ado.fan/songs/zero.webp",
  ]) {
    expect(assetUrl(url)).toBe(url);
  }
});

test("assetUrl reads PUBLIC_CDN_URL and drops its trailing slash", () => {
  const previous = process.env.PUBLIC_CDN_URL;
  process.env.PUBLIC_CDN_URL = "https://cdn.example/";
  try {
    expect(assetUrl("songs/zero")).toBe("https://cdn.example/songs/zero.webp");
  } finally {
    process.env.PUBLIC_CDN_URL = previous ?? "";
  }
});

test("only http and https values count as web links", () => {
  expect(isWebUrl("https://ado.fan")).toBe(true);
  expect(isWebUrl("HTTP://ado.fan")).toBe(true);
  expect(isWebUrl("javascript:alert(1)")).toBe(false);
  expect(isWebUrl("sm1")).toBe(false);
});

test("assetUrl keeps an image or video extension the path already has", () => {
  expect(assetUrl("tours/shinzou/ado-shinzou-live-logo.png")).toBe(
    "https://r2.ado.fan/tours/shinzou/ado-shinzou-live-logo.png",
  );
  expect(assetUrl("/hatsune-slow.mp4")).toBe("https://r2.ado.fan/hatsune-slow.mp4");
  expect(assetUrl("tours/wish/banner.JPG")).toBe(
    "https://r2.ado.fan/tours/wish/banner.JPG",
  );
});

test("assetUrl treats other dots as part of the name", () => {
  expect(assetUrl("songs/vol.2")).toBe("https://r2.ado.fan/songs/vol.2.webp");
  expect(assetUrl("songs.png/zero")).toBe("https://r2.ado.fan/songs.png/zero.webp");
});

test("only a web url has an origin worth connecting to early", () => {
  expect(webOrigin("https://i.scdn.co/image/ab676")).toBe("https://i.scdn.co");
  expect(webOrigin("")).toBeUndefined();
  expect(webOrigin("/songs/zero.webp")).toBeUndefined();
  expect(webOrigin("https://")).toBeUndefined();
});
