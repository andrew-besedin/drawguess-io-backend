export const CANVAS_WIDTH = 800;
export const CANVAS_HEIGHT = 600;

export const MAX_POINTS_PER_DRAW_EVENT = 60;
export const MAX_POINTS_PER_TURN = 50000;

export const DRAW_PALETTE = [
    '#000000',
    '#FFFFFF',
    '#7F7F7F',
    '#C3C3C3',
    '#880015',
    '#ED1C24',
    '#FF7F27',
    '#FFF200',
    '#22B14C',
    '#B5E61D',
    '#00A2E8',
    '#99D9EA',
    '#3F48CC',
    '#7092BE',
    '#A349A4',
    '#FFAEC9',
] as const;

export const BRUSH_SIZES = [4, 8, 16, 32] as const;

export enum DrawTool {
    BRUSH = 'BRUSH',
    ERASER = 'ERASER',
}

export enum DrawOperationType {
    STROKE = 'STROKE',
    FILL = 'FILL',
}

export type DrawPoint = [number, number];

export type StrokeOperation = {
    type: DrawOperationType.STROKE;
    tool: DrawTool;
    color: string;
    size: number;
    points: DrawPoint[];
};

export type FillOperation = {
    type: DrawOperationType.FILL;
    point: DrawPoint;
    color: string;
};

export type DrawOperation = StrokeOperation | FillOperation;

export const normalizePaletteColor = (color: string): string | null => {
    const normalizedColor = color.toUpperCase();

    return (DRAW_PALETTE as readonly string[]).includes(normalizedColor) ? normalizedColor : null;
};

export const isBrushSize = (size: number): boolean =>
    (BRUSH_SIZES as readonly number[]).includes(size);

export const isPointOnCanvas = ([x, y]: DrawPoint): boolean =>
    Number.isInteger(x) &&
    Number.isInteger(y) &&
    x >= 0 &&
    x <= CANVAS_WIDTH &&
    y >= 0 &&
    y <= CANVAS_HEIGHT;

export const arePointsValid = (points: DrawPoint[]): boolean =>
    points.length > 0 &&
    points.length <= MAX_POINTS_PER_DRAW_EVENT &&
    points.every(isPointOnCanvas);
