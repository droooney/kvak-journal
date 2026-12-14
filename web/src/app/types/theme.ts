export type TextColor = 'main' | 'muted';

export type HexColor = `#${string}`;

export type HslColor = `hsl(${string})`;

export type NativeColor = 'current' | HexColor | HslColor;

export type PlainColor = TextColor | NativeColor;

export type Color = PlainColor;
