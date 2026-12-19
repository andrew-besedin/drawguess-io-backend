import { countWordLetters } from './word-mask.value';

export enum AnswerVerdict {
    CORRECT = 'CORRECT',
    CLOSE = 'CLOSE',
    WRONG = 'WRONG',
}

const CLOSE_GUESS_MIN_LETTERS = 5;

export const normalizeAnswerText = (text: string): string =>
    text.trim().replace(/\s+/g, ' ').toLowerCase().replaceAll('ё', 'е');

export const calculateLevenshteinDistance = (first: string, second: string): number => {
    const firstCharacters = Array.from(first);
    const secondCharacters = Array.from(second);

    let previousRow = Array.from({ length: secondCharacters.length + 1 }, (_, index) => index);

    firstCharacters.forEach((firstCharacter, firstIndex) => {
        const currentRow = [firstIndex + 1];

        secondCharacters.forEach((secondCharacter, secondIndex) => {
            const substitutionCost = firstCharacter === secondCharacter ? 0 : 1;

            currentRow.push(
                Math.min(
                    previousRow[secondIndex + 1] + 1,
                    currentRow[secondIndex] + 1,
                    previousRow[secondIndex] + substitutionCost,
                ),
            );
        });

        previousRow = currentRow;
    });

    return previousRow[secondCharacters.length];
};

export const checkAnswer = ({ answer, word }: { answer: string; word: string }): AnswerVerdict => {
    const normalizedAnswer = normalizeAnswerText(answer);
    const normalizedWord = normalizeAnswerText(word);

    if (normalizedAnswer === normalizedWord) {
        return AnswerVerdict.CORRECT;
    }

    const isCloseGuess =
        countWordLetters(normalizedWord) >= CLOSE_GUESS_MIN_LETTERS &&
        calculateLevenshteinDistance(normalizedAnswer, normalizedWord) === 1;

    return isCloseGuess ? AnswerVerdict.CLOSE : AnswerVerdict.WRONG;
};
