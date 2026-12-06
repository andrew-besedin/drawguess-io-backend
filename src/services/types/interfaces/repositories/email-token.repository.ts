import { EmailToken } from '@/entities/email-token.entity';
import {
    RepositoryCreateMethodOptions,
    RepositoryDeleteMethodOptions,
    RepositoryFindMethodOptions,
    RepositoryUpdateMethodOptions,
} from './shared/types';

export interface IEmailTokenRepository {
    findOne(params: RepositoryFindMethodOptions): Promise<EmailToken | null>;
    create(
        values: Record<string, unknown>,
        params?: RepositoryCreateMethodOptions,
    ): Promise<EmailToken>;
    update(values: Record<string, unknown>, params: RepositoryUpdateMethodOptions): Promise<number>;
    delete(params: RepositoryDeleteMethodOptions): Promise<number>;
}
