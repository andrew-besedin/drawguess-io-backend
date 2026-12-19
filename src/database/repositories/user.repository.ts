import {
    RepositoryCreateMethodOptions,
    RepositoryFindMethodOptions,
    RepositoryUpdateMethodOptions,
} from '@/services/types/interfaces/repositories/shared/types';
import { IUserRepository } from '@/services/types/interfaces/repositories/user.repository';
import { User } from '@/entities/user.entity';
import { UserSequelize } from '@/database/schemes/user.scheme';
import { sequelize } from '@/database/sequelize';

export class UserRepository implements IUserRepository {
    mapRowToEntity = (userRow: UserSequelize): User =>
        new User({
            id: userRow.id,
            email: userRow.email,
            displayName: userRow.display_name,
            passwordHash: userRow.password_hash,
            googleId: userRow.google_id,
            emailVerifiedAt: userRow.email_verified_at,
            createdAt: userRow.created_at,
        });

    findOne = async (params: RepositoryFindMethodOptions): Promise<User | null> => {
        const userRow = await UserSequelize.findOne(params);

        if (userRow === null) {
            return null;
        }

        const user = this.mapRowToEntity(userRow);
        return user;
    };

    findOneByDisplayNameInsensitive = async (displayName: string): Promise<User | null> => {
        const userRow = await UserSequelize.findOne({
            where: sequelize.where(
                sequelize.fn('lower', sequelize.col('display_name')),
                displayName.toLowerCase(),
            ),
        });

        return userRow === null ? null : this.mapRowToEntity(userRow);
    };

    create = async (
        values: Record<string, unknown>,
        params?: RepositoryCreateMethodOptions,
    ): Promise<User> => {
        const userRow = await UserSequelize.create(values, params);

        return this.mapRowToEntity(userRow);
    };

    update = async (
        values: Record<string, unknown>,
        params: RepositoryUpdateMethodOptions,
    ): Promise<number> => {
        const [affectedRowsCount] = await UserSequelize.update(values, params);

        return affectedRowsCount;
    };
}

export const userRepository = new UserRepository();
