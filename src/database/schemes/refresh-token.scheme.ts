import { Model, DataTypes } from 'sequelize';

import { sequelize } from '@/database/sequelize';
import { UserSequelize } from '@/database/schemes/user.scheme';

export class RefreshTokenSequelize extends Model {
    declare readonly id: number;

    declare user_id: string;

    declare token_hash: string;
    declare family_id: string;

    declare expires_at: Date;
    declare revoked_at: Date | null;

    declare readonly created_at: Date;
}

RefreshTokenSequelize.init(
    {
        id: { type: DataTypes.INTEGER, autoIncrement: true, primaryKey: true },
        user_id: {
            type: DataTypes.UUID,
            allowNull: false,
            references: { model: UserSequelize, key: 'id' },
            onDelete: 'CASCADE',
        },
        token_hash: {
            type: DataTypes.CHAR(64),
            allowNull: false,
            unique: true,
        },
        family_id: {
            type: DataTypes.UUID,
            allowNull: false,
        },
        expires_at: {
            type: DataTypes.DATE,
            allowNull: false,
        },
        revoked_at: {
            type: DataTypes.DATE,
            allowNull: true,
        },
    },
    {
        sequelize,
        tableName: 'refresh_tokens',
        timestamps: true,
        createdAt: 'created_at',
        updatedAt: false,
        indexes: [{ fields: ['user_id'] }, { fields: ['family_id'] }],
    },
);
