import {
    RepositoryCreateMethodOptions,
    RepositoryDeleteMethodOptions,
    RepositoryFindMethodOptions,
    RepositoryUpdateMethodOptions,
} from '@/services/types/interfaces/repositories/shared/types';
import { IRefreshTokenRepository } from '@/services/types/interfaces/repositories/refresh-token.repository';
import { RefreshToken } from '@/entities/refresh-token.entity';
import { RefreshTokenSequelize } from '@/database/schemes/refresh-token.scheme';

export class RefreshTokenRepository implements IRefreshTokenRepository {
    mapRowToEntity = (refreshTokenRow: RefreshTokenSequelize): RefreshToken =>
        new RefreshToken({
            id: refreshTokenRow.id,
            userId: refreshTokenRow.user_id,
            tokenHash: refreshTokenRow.token_hash,
            familyId: refreshTokenRow.family_id,
            expiresAt: refreshTokenRow.expires_at,
            revokedAt: refreshTokenRow.revoked_at,
        });

    findOne = async (params: RepositoryFindMethodOptions): Promise<RefreshToken | null> => {
        const refreshTokenRow = await RefreshTokenSequelize.findOne(params);

        if (refreshTokenRow === null) {
            return null;
        }

        const refreshToken = this.mapRowToEntity(refreshTokenRow);
        return refreshToken;
    };

    create = async (
        values: Record<string, unknown>,
        params?: RepositoryCreateMethodOptions,
    ): Promise<RefreshToken> => {
        const refreshTokenRow = await RefreshTokenSequelize.create(values, params);

        return this.mapRowToEntity(refreshTokenRow);
    };

    update = async (
        values: Record<string, unknown>,
        params: RepositoryUpdateMethodOptions,
    ): Promise<number> => {
        const [affectedRowsCount] = await RefreshTokenSequelize.update(values, params);

        return affectedRowsCount;
    };

    delete = async (params: RepositoryDeleteMethodOptions): Promise<number> => {
        const deletedRowsCount = await RefreshTokenSequelize.destroy(params);

        return deletedRowsCount;
    };
}

export const refreshTokenRepository = new RefreshTokenRepository();
