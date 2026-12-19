import { Model, DataTypes } from 'sequelize';

import { sequelize } from '@/database/sequelize';

export class CategorySequelize extends Model {
    declare readonly id: number;

    declare name: string;
}

CategorySequelize.init(
    {
        id: { type: DataTypes.INTEGER, autoIncrement: true, primaryKey: true },
        name: {
            type: DataTypes.STRING(64),
            allowNull: false,
            unique: true,
        },
    },
    {
        sequelize,
        tableName: 'categories',
        timestamps: false,
    },
);
