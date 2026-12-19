import { DrawOperation, DrawOperationType, StrokeOperation } from './draw-operation.value';
import { buildWordMask } from './word-mask.value';

export enum TurnPhase {
    CHOOSING_WORD = 'CHOOSING_WORD',
    DRAWING = 'DRAWING',
    ENDED = 'ENDED',
}

type RoomTurnState = {
    id: number;
    drawerId: string;
    phase: TurnPhase;
    wordOptions: string[];
    word: string | null;
    choosingDeadline: number;
    drawingStartedAt: number | null;
    drawingDeadline: number | null;
    revealedPositions: Set<number>;
    hintTimes: number[];
    revealedHintsCount: number;
    guessedPoints: Map<string, number>;
    operations: DrawOperation[];
    openStroke: StrokeOperation | null;
    pointsCount: number;
};

export class RoomTurn {
    private state: RoomTurnState;

    constructor(params: {
        id: number;
        drawerId: string;
        wordOptions: string[];
        choosingDeadline: number;
    }) {
        this.state = {
            ...params,
            phase: TurnPhase.CHOOSING_WORD,
            word: null,
            drawingStartedAt: null,
            drawingDeadline: null,
            revealedPositions: new Set(),
            hintTimes: [],
            revealedHintsCount: 0,
            guessedPoints: new Map(),
            operations: [],
            openStroke: null,
            pointsCount: 0,
        };
    }

    get id(): number {
        return this.state.id;
    }

    get drawerId(): string {
        return this.state.drawerId;
    }

    get phase(): TurnPhase {
        return this.state.phase;
    }

    get wordOptions(): string[] {
        return [...this.state.wordOptions];
    }

    get word(): string | null {
        return this.state.word;
    }

    get choosingDeadline(): number {
        return this.state.choosingDeadline;
    }

    get drawingStartedAt(): number | null {
        return this.state.drawingStartedAt;
    }

    get drawingDeadline(): number | null {
        return this.state.drawingDeadline;
    }

    get hintTimes(): number[] {
        return [...this.state.hintTimes];
    }

    get revealedPositions(): ReadonlySet<number> {
        return this.state.revealedPositions;
    }

    get mask(): string | null {
        return this.state.word === null
            ? null
            : buildWordMask(this.state.word, this.state.revealedPositions);
    }

    get guessedPlayerIds(): string[] {
        return [...this.state.guessedPoints.keys()];
    }

    get guessedPoints(): ReadonlyMap<string, number> {
        return this.state.guessedPoints;
    }

    get pointsCount(): number {
        return this.state.pointsCount;
    }

    get openStroke(): StrokeOperation | null {
        return this.state.openStroke;
    }

    get drawOperations(): DrawOperation[] {
        return this.state.openStroke === null
            ? [...this.state.operations]
            : [...this.state.operations, this.state.openStroke];
    }

    hasGuessed = (playerId: string): boolean => this.state.guessedPoints.has(playerId);

    hasPendingHint = (): boolean => this.state.revealedHintsCount < this.state.hintTimes.length;

    startDrawing = ({
        word,
        now,
        drawTimeMs,
        hintTimes,
    }: {
        word: string;
        now: number;
        drawTimeMs: number;
        hintTimes: number[];
    }): void => {
        this.state.phase = TurnPhase.DRAWING;
        this.state.word = word;
        this.state.drawingStartedAt = now;
        this.state.drawingDeadline = now + drawTimeMs;
        this.state.hintTimes = hintTimes;
    };

    revealPosition = (position: number): void => {
        this.state.revealedPositions.add(position);
        this.state.revealedHintsCount += 1;
    };

    skipHint = (): void => {
        this.state.revealedHintsCount += 1;
    };

    registerGuess = (playerId: string, points: number): void => {
        this.state.guessedPoints.set(playerId, points);
    };

    end = (): void => {
        this.closeOpenStroke();
        this.state.phase = TurnPhase.ENDED;
    };

    openNewStroke = (stroke: StrokeOperation): void => {
        this.closeOpenStroke();
        this.state.openStroke = { ...stroke, points: [...stroke.points] };
        this.state.pointsCount += stroke.points.length;
    };

    appendToOpenStroke = (points: StrokeOperation['points']): void => {
        if (this.state.openStroke === null) {
            return;
        }

        this.state.openStroke.points.push(...points);
        this.state.pointsCount += points.length;
    };

    closeOpenStroke = (): boolean => {
        if (this.state.openStroke === null) {
            return false;
        }

        this.state.operations.push(this.state.openStroke);
        this.state.openStroke = null;

        return true;
    };

    addFill = (fill: Extract<DrawOperation, { type: DrawOperationType.FILL }>): void => {
        this.closeOpenStroke();
        this.state.operations.push(fill);
        this.state.pointsCount += 1;
    };

    undoLastOperation = (): boolean => {
        this.closeOpenStroke();

        return this.state.operations.pop() !== undefined;
    };

    clearOperations = (): void => {
        this.state.operations = [];
        this.state.openStroke = null;
    };
}
