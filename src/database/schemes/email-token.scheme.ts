import { Model, DataTypes } from 'sequelize';

import { sequelize } from '@/database/sequelize';
import { UserSequelize } from '@/database/schemes/user.scheme';

export enum EmailTokenSequelizePurpose {
    VERIFY_EMAIL = 'VERIFY_EMAIL',
    RESET_PASSWORD = 'RESET_PASSWORD',
}

export class EmailTokenSequelize extends Model {
    declare readonly id: number;

    declare user_id: string;

    declare token_hash: string;
    declare purpose: EmailTokenSequelizePurpose;

    declare expires_at: Date;
    declare used_at: Date | null;

    declare readonly created_at: Date;
}

EmailTokenSequelize.init(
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
        purpose: {
            type: DataTypes.ENUM(...Object.values(EmailTokenSequelizePurpose)),
            allowNull: false,
        },
        expires_at: {
            type: DataTypes.DATE,
            allowNull: false,
        },
        used_at: {
            type: DataTypes.DATE,
            allowNull: true,
        },
    },
    {
        sequelize,
        tableName: 'email_tokens',
        timestamps: true,
        createdAt: 'created_at',
        updatedAt: false,
        indexes: [{ fields: ['user_id', 'purpose'] }],
    },
);
