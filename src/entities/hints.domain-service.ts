import { countWordLetters, getLetterPositions } from './word-mask.value';

export const calculateHintsCount = (word: string): number =>
    Math.floor(countWordLetters(word) / 3);

export const calculateHintTimes = ({
    drawingStartedAt,
    drawTimeMs,
    hintsCount,
}: {
    drawingStartedAt: number;
    drawTimeMs: number;
    hintsCount: number;
}): number[] =>
    Array.from(
        { length: hintsCount },
        (_, index) => drawingStartedAt + ((index + 1) * drawTimeMs) / (hintsCount + 1),
    );

export const pickHintPosition = ({
    word,
    revealedPositions,
    random,
}: {
    word: string;
    revealedPositions: ReadonlySet<number>;
    random: () => number;
}): number | null => {
    const hiddenPositions = getLetterPositions(word).filter(
        (position) => !revealedPositions.has(position),
    );

    if (hiddenPositions.length === 0) {
        return null;
    }

    return hiddenPositions[Math.floor(random() * hiddenPositions.length)];
};
