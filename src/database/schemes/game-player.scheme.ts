import { Model, DataTypes } from 'sequelize';

import { sequelize } from '@/database/sequelize';
import { GameSequelize } from '@/database/schemes/game.scheme';
import { UserSequelize } from '@/database/schemes/user.scheme';

export class GamePlayerSequelize extends Model {
    declare readonly game_id: string;
    declare readonly user_id: string;

    declare place: number;
    declare score: number;
    declare words_guessed: number;
    declare words_drawn: number;
}

GamePlayerSequelize.init(
    {
        game_id: {
            type: DataTypes.UUID,
            primaryKey: true,
            references: { model: GameSequelize, key: 'id' },
            onDelete: 'CASCADE',
        },
        user_id: {
            type: DataTypes.UUID,
            primaryKey: true,
            references: { model: UserSequelize, key: 'id' },
            onDelete: 'CASCADE',
        },
        place: {
            type: DataTypes.INTEGER,
            allowNull: false,
            validate: { min: 1 },
        },
        score: {
            type: DataTypes.INTEGER,
            allowNull: false,
            validate: { min: 0 },
        },
        words_guessed: {
            type: DataTypes.INTEGER,
            allowNull: false,
            validate: { min: 0 },
        },
        words_drawn: {
            type: DataTypes.INTEGER,
            allowNull: false,
            validate: { min: 0 },
        },
    },
    {
        sequelize,
        tableName: 'game_players',
        timestamps: false,
        indexes: [{ fields: ['user_id'] }],
    },
);
