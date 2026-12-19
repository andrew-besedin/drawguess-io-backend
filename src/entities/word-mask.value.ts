export const MASK_HIDDEN_LETTER = '_';

const isWordLetter = (character: string): boolean => character !== ' ' && character !== '-';

export const getLetterPositions = (word: string): number[] =>
    Array.from(word).reduce<number[]>((positions, character, index) => {
        if (isWordLetter(character)) {
            positions.push(index);
        }

        return positions;
    }, []);

export const countWordLetters = (word: string): number => getLetterPositions(word).length;

export const buildWordMask = (word: string, revealedPositions: ReadonlySet<number>): string =>
    Array.from(word)
        .map((character, index) =>
            !isWordLetter(character) || revealedPositions.has(index)
                ? character
                : MASK_HIDDEN_LETTER,
        )
        .join('');
