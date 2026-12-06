export type DeleteExpiredTokensDTOData = {
    deletedRefreshTokensCount: number;
    deletedEmailTokensCount: number;
};

export type DeleteExpiredTokensDTO = {
    success: true;
    data: DeleteExpiredTokensDTOData;
};
