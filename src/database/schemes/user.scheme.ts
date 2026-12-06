import { Model, DataTypes } from 'sequelize';

import { sequelize } from '@/database/sequelize';
import { generateId } from '@/utils/generate-id';
import { UserUniqueConstraint } from '@/services/types/interfaces/repositories/user.repository';

export class UserSequelize extends Model {
    declare readonly id: string;

    declare email: string;
    declare display_name: string;

    declare password_hash: string | null;
    declare google_id: string | null;

    declare email_verified_at: Date | null;

    declare readonly created_at: Date;

    declare readonly updated_at: Date;
}

UserSequelize.init(
    {
        id: { type: DataTypes.UUID, defaultValue: generateId, primaryKey: true },
        email: {
            type: DataTypes.STRING(254),
            allowNull: false,
            unique: UserUniqueConstraint.EMAIL,
            validate: {
                isEmail: true,
                isLowercase: true,
            },
        },
        display_name: {
            type: DataTypes.STRING(20),
            allowNull: false,
            validate: {
                len: [2, 20],
            },
        },
        password_hash: {
            type: DataTypes.STRING(60),
            allowNull: true,
        },
        google_id: {
            type: DataTypes.STRING,
            allowNull: true,
            unique: UserUniqueConstraint.GOOGLE_ID,
        },
        email_verified_at: {
            type: DataTypes.DATE,
            allowNull: true,
        },
    },
    {
        sequelize,
        tableName: 'users',
        timestamps: true,
        createdAt: 'created_at',
        updatedAt: 'updated_at',
        indexes: [
            {
                name: UserUniqueConstraint.DISPLAY_NAME,
                unique: true,
                fields: [sequelize.fn('lower', sequelize.col('display_name'))],
            },
        ],
    },
);
