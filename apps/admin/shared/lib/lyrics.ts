export function formatLyricsMarkdown(text: string): string {
  return text.replaceAll("\n", "  \n");
}
