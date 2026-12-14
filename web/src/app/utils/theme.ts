import { Color, HexColor, HslColor, TextColor } from '@/app/types/theme';

export function isHexColor(color: Color): color is HexColor {
  return color.startsWith('#');
}

export function isHslColor(color: Color): color is HslColor {
  return color.startsWith('hsl(') && color.endsWith(')');
}

export function getTextColorCssValue(color: TextColor): string {
  const variableName: Record<TextColor, string> = {
    main: 'text',
    muted: 'text-muted',
  };

  return `var(--${variableName[color]})`;
}

export function getColorCssValue(color: Color | undefined): string | undefined {
  if (!color) {
    return;
  }

  if (color === 'current') {
    return 'currentColor';
  }

  if (color === 'main' || color === 'muted') {
    return getTextColorCssValue(color);
  }

  if (isHexColor(color) || isHslColor(color)) {
    return color;
  }
}
