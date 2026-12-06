import { WhereOptions } from 'sequelize';

import {
    RepositoryCreateMethodOptions,
    RepositoryDeleteMethodOptions,
    RepositoryFindMethodOptions,
    RepositoryUpdateMethodOptions,
} from '@/services/types/interfaces/repositories/shared/types';
import { IEmailTokenRepository } from '@/services/types/interfaces/repositories/email-token.repository';
import { EmailToken, EmailTokenPurpose } from '@/entities/email-token.entity';
import {
    EmailTokenSequelize,
    EmailTokenSequelizePurpose,
} from '@/database/schemes/email-token.scheme';
import { assertNever } from '@/utils/assert-never';

export class EmailTokenRepository implements IEmailTokenRepository {
    private mapPurposeFromDB = (purpose: EmailTokenSequelizePurpose): EmailTokenPurpose => {
        switch (purpose) {
            case EmailTokenSequelizePurpose.VERIFY_EMAIL:
                return EmailTokenPurpose.VERIFY_EMAIL;
            case EmailTokenSequelizePurpose.RESET_PASSWORD:
                return EmailTokenPurpose.RESET_PASSWORD;
            default:
                return assertNever(purpose);
        }
    };

    private mapPurposeToDB = (purpose: unknown): EmailTokenSequelizePurpose | undefined => {
        if (purpose === EmailTokenPurpose.VERIFY_EMAIL) {
            return EmailTokenSequelizePurpose.VERIFY_EMAIL;
        }

        if (purpose === EmailTokenPurpose.RESET_PASSWORD) {
            return EmailTokenSequelizePurpose.RESET_PASSWORD;
        }

        return undefined;
    };

    private mapWhereToDB = (where: WhereOptions | undefined): WhereOptions | undefined => {
        if (where === undefined) {
            return undefined;
        }

        const { purpose, ...restWhere } = where as Record<string, unknown>;

        return {
            ...restWhere,
            ...(purpose !== undefined ? { purpose: this.mapPurposeToDB(purpose) ?? purpose } : {}),
        };
    };

    mapRowToEntity = (emailTokenRow: EmailTokenSequelize): EmailToken =>
        new EmailToken({
            id: emailTokenRow.id,
            userId: emailTokenRow.user_id,
            tokenHash: emailTokenRow.token_hash,
            purpose: this.mapPurposeFromDB(emailTokenRow.purpose),
            expiresAt: emailTokenRow.expires_at,
            usedAt: emailTokenRow.used_at,
            createdAt: emailTokenRow.created_at,
        });

    findOne = async (params: RepositoryFindMethodOptions): Promise<EmailToken | null> => {
        const emailTokenRow = await EmailTokenSequelize.findOne({
            ...params,
            where: this.mapWhereToDB(params.where),
        });

        if (emailTokenRow === null) {
            return null;
        }

        const emailToken = this.mapRowToEntity(emailTokenRow);
        return emailToken;
    };

    create = async (
        values: Record<string, unknown>,
        params?: RepositoryCreateMethodOptions,
    ): Promise<EmailToken> => {
        const purposeDB = this.mapPurposeToDB(values.purpose);

        const emailTokenRow = await EmailTokenSequelize.create(
            {
                ...values,
                purpose: purposeDB,
            },
            params,
        );

        return this.mapRowToEntity(emailTokenRow);
    };

    update = async (
        values: Record<string, unknown>,
        params: RepositoryUpdateMethodOptions,
    ): Promise<number> => {
        const purposeDB = this.mapPurposeToDB(values.purpose);

        const [affectedRowsCount] = await EmailTokenSequelize.update(
            {
                ...values,
                ...(purposeDB !== undefined ? { purpose: purposeDB } : {}),
            },
            {
                ...params,
                where: this.mapWhereToDB(params.where) ?? {},
            },
        );

        return affectedRowsCount;
    };

    delete = async (params: RepositoryDeleteMethodOptions): Promise<number> => {
        const deletedRowsCount = await EmailTokenSequelize.destroy({
            ...params,
            where: this.mapWhereToDB(params.where),
        });

        return deletedRowsCount;
    };
}

export const emailTokenRepository = new EmailTokenRepository();
