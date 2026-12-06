import nodemailer, { Transporter } from 'nodemailer';

import { config } from '@/config';

class MailerHelper {
    private transporter: Transporter = nodemailer.createTransport({
        host: config.SMTP_HOST,
        port: config.SMTP_PORT,
        secure: config.SMTP_SECURE,
        auth:
            config.SMTP_USER === undefined
                ? undefined
                : {
                      user: config.SMTP_USER,
                      pass: config.SMTP_PASSWORD,
                  },
    });

    private sendMail = async ({
        to,
        subject,
        text,
    }: {
        to: string;
        subject: string;
        text: string;
    }): Promise<void> => {
        await this.transporter.sendMail({
            from: config.EMAIL_FROM,
            to,
            subject,
            text,
        });
    };

    sendEmailVerification = ({
        to,
        displayName,
        link,
    }: {
        to: string;
        displayName: string;
        link: string;
    }): Promise<void> =>
        this.sendMail({
            to,
            subject: 'Подтверждение адреса электронной почты',
            text: [
                `Здравствуйте, ${displayName}!`,
                '',
                'Чтобы подтвердить адрес электронной почты и активировать учётную запись, перейдите по ссылке:',
                link,
                '',
                'Ссылка действует 24 часа. Если вы не регистрировались, просто проигнорируйте это письмо.',
            ].join('\n'),
        });

    sendPasswordReset = ({
        to,
        displayName,
        link,
    }: {
        to: string;
        displayName: string;
        link: string;
    }): Promise<void> =>
        this.sendMail({
            to,
            subject: 'Восстановление пароля',
            text: [
                `Здравствуйте, ${displayName}!`,
                '',
                'Чтобы задать новый пароль, перейдите по ссылке:',
                link,
                '',
                'Ссылка действует 1 час. Если вы не запрашивали восстановление пароля, просто проигнорируйте это письмо.',
            ].join('\n'),
        });
}

export const mailerHelper = new MailerHelper();
