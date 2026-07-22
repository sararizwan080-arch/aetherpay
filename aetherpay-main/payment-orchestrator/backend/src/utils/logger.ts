import winston from 'winston';

const { combine, timestamp, json, colorize, printf } = winston.format;

const logFormat = process.env.NODE_ENV === 'production'
    ? combine(timestamp(), json())
    : combine(
        colorize(),
        timestamp(),
        printf((info) => {
            const { level, message, timestamp, ...meta } = info as any;
            return `${timestamp} ${level}: ${message} ${Object.keys(meta).length ? JSON.stringify(meta) : ''}`;
        })
    );

export const logger = winston.createLogger({
    level: process.env.LOG_LEVEL || 'info',
    format: logFormat,
    transports: [
        new winston.transports.Console()
    ],
});

// Backward compatibility (if needed)
export enum LogLevel {
    INFO = 'info',
    WARN = 'warn',
    ERROR = 'error',
    DEBUG = 'debug',
}
