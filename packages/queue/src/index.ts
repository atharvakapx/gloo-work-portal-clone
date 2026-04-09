export interface QueueService {
    initialize(): Promise<void>;
    shutdown(): Promise<void>;

    addJob<T = unknown>(
        queueName: string,
        data: T,
        options?: JobOptions
    ): Promise<string>;

    registerWorker<T = unknown>(
        queueName: string,
        processor: JobProcessor<T>,
        options?: WorkerOptions
    ): Promise<void>;

    getQueueStats(queueNames?: string[]): Promise<QueueStats>;
}

export interface JobOptions {
    priority?: number;
    delay?: number;
    retries?: number;
    startAfter?: Date;
    id?: string;
}

export interface WorkerOptions {
    concurrency?: number;
}

export interface JobProcessor<T = unknown> {
    (job: Job<T>): Promise<unknown>;
}

export interface Job<T = unknown> {
    id: string;
    data: T;
    progress(percentage: number): Promise<void>;
}

export interface QueueStats {
    [queueName: string]: {
        waiting: number;
        active: number;
        completed: number;
        failed: number;
    };
}

import { DB_ENV } from "@gloo-work-portal/env/db";
import PgBoss from "pg-boss";

export class PostgreSQLQueueService implements QueueService {
    private boss: PgBoss | null = null;

    async initialize(): Promise<void> {
        if (this.boss) return;

        console.log("Initializing PG Boss with database");

        this.boss = new PgBoss({
            connectionString: DB_ENV.DATABASE_URL,
            retryLimit: 3,
            retryDelay: 30,
            retryBackoff: true,
            deleteAfterHours: 48,
            max: 10,
        });

        try {
            this.boss = await this.boss.start();
            console.log("Queue service initialized successfully");
            console.log(
                "PG Boss using 'public' schema - tables created successfully"
            );
        } catch (error) {
            console.error("Failed to initialize PG Boss:", error);
            throw error;
        }
    }

    async shutdown(): Promise<void> {
        if (this.boss) {
            await this.boss.stop();
            this.boss = null;
            console.log("Queue service stopped");
        }
    }

    private async ensureQueueExists(queueName: string): Promise<void> {
        if (!this.boss) throw new Error("Queue service not initialized");

        try {
            const existingQueue = await this.boss.getQueue(queueName);

            if (!existingQueue) {
                await this.boss.createQueue(queueName);
                console.log(`Queue '${queueName}' created`);
            } else {
                console.log(`Queue '${queueName}' already exists`);
            }
        } catch (error) {
            console.error(
                `Failed to ensure queue '${queueName}' exists:`,
                error
            );
            throw error;
        }
    }

    async addJob<T>(
        queueName: string,
        data: T,
        options: JobOptions = {}
    ): Promise<string> {
        if (!this.boss) throw new Error("Queue service not initialized");

        await this.ensureQueueExists(queueName);

        const jobOptions = {
            priority: options.priority || 10,
            startAfter:
                options.startAfter ||
                (options.delay
                    ? new Date(Date.now() + options.delay * 1000)
                    : undefined),
            retryLimit: options.retries || 3,
            retryDelay: 30,
            retryBackoff: true,
        };

        const jobId = await this.boss.send(
            queueName,
            data as object,
            jobOptions
        );

        console.log(`Job sent to queue '${queueName}' with ID: ${jobId}`);
        return jobId || "";
    }

    async registerWorker<T>(
        queueName: string,
        processor: JobProcessor<T>,
        options: WorkerOptions = {}
    ): Promise<void> {
        if (!this.boss) throw new Error("Queue service not initialized");

        await this.ensureQueueExists(queueName);

        const pgBossHandler = async (
            jobs: Array<{ id: string; data: unknown }>
        ) => {
            for (const job of jobs) {
                const jobWrapper: Job<T> = {
                    id: job.id,
                    data: job.data as T,
                    progress: async (percentage: number) => {
                        console.log(`Job ${job.id} progress: ${percentage}%`);
                    },
                };

                await processor(jobWrapper);
            }
        };

        const workOptions = options.concurrency
            ? { batchSize: options.concurrency }
            : {};
        await this.boss.work(queueName, workOptions, pgBossHandler);

        console.log(`Registered worker for queue: ${queueName}`);
    }

    async getQueueStats(queueNames?: string[]): Promise<QueueStats> {
        if (!this.boss) throw new Error("Queue service not initialized");

        const stats: QueueStats = {};

        if (queueNames) {
            for (const queueName of queueNames) {
                stats[queueName] = {
                    waiting: 0,
                    active: 0,
                    completed: 0,
                    failed: 0,
                };
            }
        }

        return stats;
    }
}

let queueService: QueueService | null = null;

export function getQueueService(): QueueService {
    if (!queueService) {
        queueService = new PostgreSQLQueueService();
    }
    return queueService;
}

export async function initializeQueue(): Promise<QueueService> {
    const service = getQueueService();
    await service.initialize();
    return service;
}
