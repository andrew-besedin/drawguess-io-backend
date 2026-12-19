import { Model, DataTypes } from 'sequelize';

import { sequelize } from '@/database/sequelize';
import { CategorySequelize } from '@/database/schemes/category.scheme';
import { generateId } from '@/utils/generate-id';

export class GameSequelize extends Model {
    declare readonly id: string;

    declare category_id: number;

    declare rounds: number;
    declare players_count: number;

    declare started_at: Date;
    declare finished_at: Date;
}

GameSequelize.init(
    {
        id: { type: DataTypes.UUID, defaultValue: generateId, primaryKey: true },
        category_id: {
            type: DataTypes.INTEGER,
            allowNull: false,
            references: { model: CategorySequelize, key: 'id' },
        },
        rounds: {
            type: DataTypes.INTEGER,
            allowNull: false,
            validate: { min: 1, max: 10 },
        },
        players_count: {
            type: DataTypes.INTEGER,
            allowNull: false,
            validate: { min: 2, max: 12 },
        },
        started_at: {
            type: DataTypes.DATE,
            allowNull: false,
        },
        finished_at: {
            type: DataTypes.DATE,
            allowNull: false,
        },
    },
    {
        sequelize,
        tableName: 'games',
        timestamps: false,
        indexes: [{ fields: ['category_id'] }],
    },
);
