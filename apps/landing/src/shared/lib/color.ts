const SIX_DIGIT_HEX = /^#[\da-f]{6}$/i;

function srgbChannelToLinear(channel: number): number {
  const v = channel / 255;
  return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
}

function hexToRgb(hex: string) {
  return {
    r: Number.parseInt(hex.slice(1, 3), 16),
    g: Number.parseInt(hex.slice(3, 5), 16),
    b: Number.parseInt(hex.slice(5, 7), 16),
  };
}

function getRelativeLuminance(hex: string): number {
  const { r, g, b } = hexToRgb(hex);
  return (
    0.2126 * srgbChannelToLinear(r) +
    0.7152 * srgbChannelToLinear(g) +
    0.0722 * srgbChannelToLinear(b)
  );
}

export function getContrastColor(hex: string): "white" | "black" {
  return getRelativeLuminance(hex) > 0.179 ? "black" : "white";
}

export function getThemeSurface(hex: string): string {
  const lightnessClause =
    getContrastColor(hex) === "black" ? "max(l, 0.75)" : "min(l, 0.35)";
  return `oklch(from ${hex} ${lightnessClause} min(c, 0.20) h)`;
}

export function themeStyle(
  color: string | undefined,
): Record<string, string> | undefined {
  if (!color || !SIX_DIGIT_HEX.test(color)) {
    return undefined;
  }
  return {
    "--theme-surface": getThemeSurface(color),
    "--theme-contrast": getContrastColor(color),
  };
}
