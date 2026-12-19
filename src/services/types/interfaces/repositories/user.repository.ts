import { User } from '@/entities/user.entity';
import {
    RepositoryCreateMethodOptions,
    RepositoryFindMethodOptions,
    RepositoryUpdateMethodOptions,
} from './shared/types';

export enum UserUniqueConstraint {
    EMAIL = 'users_email_key',
    DISPLAY_NAME = 'users_display_name_lower_key',
    GOOGLE_ID = 'users_google_id_key',
}

export interface IUserRepository {
    findOne(params: RepositoryFindMethodOptions): Promise<User | null>;
    findOneByDisplayNameInsensitive(displayName: string): Promise<User | null>;
    create(values: Record<string, unknown>, params?: RepositoryCreateMethodOptions): Promise<User>;
    update(values: Record<string, unknown>, params: RepositoryUpdateMethodOptions): Promise<number>;
}
