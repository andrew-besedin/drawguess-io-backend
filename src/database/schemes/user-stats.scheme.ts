import { Model, DataTypes } from 'sequelize';

import { sequelize } from '@/database/sequelize';
import { UserSequelize } from '@/database/schemes/user.scheme';

export const USER_STATS_USER_ASSOCIATION = 'user';

export class UserStatsSequelize extends Model {
    declare readonly user_id: string;

    declare games_played: number;
    declare wins: number;
    declare total_score: number;
    declare words_guessed: number;
    declare words_drawn: number;

    declare readonly user?: UserSequelize;
}

const counterColumn = () => ({
    type: DataTypes.INTEGER,
    allowNull: false,
    defaultValue: 0,
    validate: { min: 0 },
});

UserStatsSequelize.init(
    {
        user_id: {
            type: DataTypes.UUID,
            primaryKey: true,
            references: { model: UserSequelize, key: 'id' },
            onDelete: 'CASCADE',
        },
        games_played: counterColumn(),
        wins: counterColumn(),
        total_score: counterColumn(),
        words_guessed: counterColumn(),
        words_drawn: counterColumn(),
    },
    {
        sequelize,
        tableName: 'user_stats',
        timestamps: false,
        indexes: [{ fields: ['total_score'] }, { fields: ['wins'] }],
    },
);

UserStatsSequelize.belongsTo(UserSequelize, {
    foreignKey: 'user_id',
    as: USER_STATS_USER_ASSOCIATION,
});
