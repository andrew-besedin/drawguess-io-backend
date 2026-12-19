export const calculateGuesserScore = ({
    remainingMs,
    drawTimeMs,
}: {
    remainingMs: number;
    drawTimeMs: number;
}): number => {
    const remainingShare = Math.min(Math.max(remainingMs / drawTimeMs, 0), 1);

    return Math.round(50 + 50 * remainingShare);
};

export const calculateDrawerScore = ({
    guessedCount,
    guessersCount,
}: {
    guessedCount: number;
    guessersCount: number;
}): number => {
    if (guessersCount === 0 || guessedCount === 0) {
        return 0;
    }

    return Math.round((100 * guessedCount) / guessersCount);
};
