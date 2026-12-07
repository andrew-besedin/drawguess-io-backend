import nodemailer, { Transporter } from 'nodemailer';

import { mailerWorkerConfig } from '@/config/mailer-worker';

class MailerHelper {
    private transporter: Transporter = nodemailer.createTransport({
        host: mailerWorkerConfig.SMTP_HOST,
        port: mailerWorkerConfig.SMTP_PORT,
        secure: mailerWorkerConfig.SMTP_SECURE,
        auth:
            mailerWorkerConfig.SMTP_USER === undefined
                ? undefined
                : {
                      user: mailerWorkerConfig.SMTP_USER,
                      pass: mailerWorkerConfig.SMTP_PASSWORD,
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
            from: mailerWorkerConfig.EMAIL_FROM,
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
