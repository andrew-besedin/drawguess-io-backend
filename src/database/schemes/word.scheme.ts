import { Model, DataTypes } from 'sequelize';

import { sequelize } from '@/database/sequelize';
import { CategorySequelize } from '@/database/schemes/category.scheme';

export const WORD_TEXT_PATTERN = /^[а-я]+(?:[ -][а-я]+)*$/;

export class WordSequelize extends Model {
    declare readonly id: number;

    declare category_id: number;

    declare text: string;
}

WordSequelize.init(
    {
        id: { type: DataTypes.INTEGER, autoIncrement: true, primaryKey: true },
        category_id: {
            type: DataTypes.INTEGER,
            allowNull: false,
            references: { model: CategorySequelize, key: 'id' },
            onDelete: 'CASCADE',
        },
        text: {
            type: DataTypes.STRING(64),
            allowNull: false,
            validate: {
                is: WORD_TEXT_PATTERN,
            },
        },
    },
    {
        sequelize,
        tableName: 'words',
        timestamps: false,
        indexes: [{ unique: true, fields: ['category_id', 'text'] }],
    },
);
