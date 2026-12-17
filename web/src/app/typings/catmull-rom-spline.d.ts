declare module '@yr/catmull-rom-spline' {
  const spline: {
    points: (points: number[][]) => number[][];
    slice: (points: number[][], start: number, end: number) => number[][];
    svgPath: (points: number[][]) => string;
  };

  export = spline;
}
