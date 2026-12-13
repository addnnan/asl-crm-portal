/**
 * Converts a #RRGGBB hex color into CSS HSL triple "H S% L%"
 * compatible with Tailwind's `hsl(var(--token) / <alpha-value>)`.
 */
export function hexToHslTuple(hex: string): string | null {
  const clean = hex.trim().replace(/^#/, "");
  if (!/^[0-9a-fA-F]{6}$/.test(clean)) return null;

  const r = parseInt(clean.slice(0, 2), 16) / 255;
  const g = parseInt(clean.slice(2, 4), 16) / 255;
  const b = parseInt(clean.slice(4, 6), 16) / 255;

  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const l = (max + min) / 2;

  let h = 0;
  let s = 0;
  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    switch (max) {
      case r:
        h = (g - b) / d + (g < b ? 6 : 0);
        break;
      case g:
        h = (b - r) / d + 2;
        break;
      case b:
        h = (r - g) / d + 4;
        break;
    }
    h /= 6;
  }

  return `${Math.round(h * 360)} ${Math.round(s * 100)}% ${Math.round(l * 100)}%`;
}

/**
 * Returns an accessible foreground HSL tuple ("0 0% 100%" or "222 47% 11%")
 * based on relative WCAG luminance of the background hex color.
 */
export function getContrastForegroundHsl(hex: string): string {
  const clean = hex.trim().replace(/^#/, "");
  if (!/^[0-9a-fA-F]{6}$/.test(clean)) return "0 0% 100%";

  const toLinear = (c: number) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  };
  const r = toLinear(parseInt(clean.slice(0, 2), 16));
  const g = toLinear(parseInt(clean.slice(2, 4), 16));
  const b = toLinear(parseInt(clean.slice(4, 6), 16));
  const luminance = 0.2126 * r + 0.7152 * g + 0.0722 * b;

  return luminance > 0.42 ? "222 47% 11%" : "0 0% 100%";
}

export function getFontFamilyStack(font: string): string {
  switch (font) {
    case "Plus Jakarta Sans":
      return "'Plus Jakarta Sans', 'Inter', sans-serif";
    case "Poppins":
      return "'Poppins', 'Inter', sans-serif";
    case "DM Sans":
      return "'DM Sans', 'Inter', sans-serif";
    case "System UI":
      return "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif";
    case "Inter":
    default:
      return "'Inter', sans-serif";
  }
}
