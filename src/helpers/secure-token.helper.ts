import crypto from 'node:crypto';

class SecureTokenHelper {
    private TOKEN_BYTES_LENGTH = 32;

    generateToken = (): string => crypto.randomBytes(this.TOKEN_BYTES_LENGTH).toString('base64url');

    hashToken = ({ token }: { token: string }): string =>
        crypto.createHash('sha256').update(token).digest('hex');
}

export const secureTokenHelper = new SecureTokenHelper();
