export type VideoSite = "youtube" | "nico";

export function videoEmbed(site: VideoSite, id: string) {
  if (site === "nico") {
    return {
      src: `https://embed.nicovideo.jp/watch/${id}?autoplay=0`,
      watchUrl: `https://www.nicovideo.jp/watch/${id}`,
      allow: "encrypted-media",
    };
  }
  const params = new URLSearchParams({ enablejsapi: "1", rel: "0", playlist: id });
  return {
    src: `https://www.youtube-nocookie.com/embed/${id}?${params.toString()}`,
    watchUrl: `https://www.youtube.com/watch?v=${id}`,
    allow:
      "accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share",
  };
}
