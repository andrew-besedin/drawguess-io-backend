import { RefreshToken } from '@/entities/refresh-token.entity';
import {
    RepositoryCreateMethodOptions,
    RepositoryDeleteMethodOptions,
    RepositoryFindMethodOptions,
    RepositoryUpdateMethodOptions,
} from './shared/types';

export interface IRefreshTokenRepository {
    findOne(params: RepositoryFindMethodOptions): Promise<RefreshToken | null>;
    create(
        values: Record<string, unknown>,
        params?: RepositoryCreateMethodOptions,
    ): Promise<RefreshToken>;
    update(values: Record<string, unknown>, params: RepositoryUpdateMethodOptions): Promise<number>;
    delete(params: RepositoryDeleteMethodOptions): Promise<number>;
}
