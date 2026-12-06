import crypto from 'node:crypto';
import bcrypt from 'bcryptjs';

class PasswordHelper {
    private SALT_ROUNDS = 10;

    private dummyPasswordHash = bcrypt.hashSync(crypto.randomUUID(), this.SALT_ROUNDS);

    hashPassword = ({ password }: { password: string }): Promise<string> =>
        bcrypt.hash(password, this.SALT_ROUNDS);

    verifyPassword = async ({
        password,
        passwordHash,
    }: {
        password: string;
        passwordHash: string | null;
    }): Promise<boolean> => {
        if (passwordHash === null) {
            await bcrypt.compare(password, this.dummyPasswordHash);
            return false;
        }

        return bcrypt.compare(password, passwordHash);
    };
}

export const passwordHelper = new PasswordHelper();
