module.exports = {
    apps: [
        // API Process - handles HTTP requests
        {
            name: "gloo-api",
            script: "./apps/api/dist/index.js",
            instances: 1,
            exec_mode: "fork",
            env: {
                NODE_ENV: "production",
            },
            env_production: {
                NODE_ENV: "production",
                API_PORT: process.env.API_PORT || 8000,
            },
            max_memory_restart: "1G",
            error_file: "/app/logs/gloo-api-error.log",
            out_file: "/app/logs/gloo-api-out.log",
            log_file: "/app/logs/gloo-api-combined.log",
            merge_logs: true,
            time: true,
            kill_timeout: 5000,
            max_restarts: 10,
            min_uptime: "10s",
            restart_delay: 4000,
            watch: false,
            ignore_watch: ["node_modules", "logs"],
        },

        // Worker Process - handles background jobs
        {
            name: "gloo-worker",
            script: "./apps/api/dist/workers/queue-worker.js",
            instances: 1,
            exec_mode: "fork",
            env: {
                NODE_ENV: "production",
            },
            env_production: {
                NODE_ENV: "production",
                WORKER_CONCURRENCY: process.env.WORKER_CONCURRENCY || 5,
            },
            max_memory_restart: "512M",
            error_file: "/app/logs/gloo-worker-error.log",
            out_file: "/app/logs/gloo-worker-out.log",
            log_file: "/app/logs/gloo-worker-combined.log",
            merge_logs: true,
            time: true,
            kill_timeout: 10000,
            max_restarts: 10,
            min_uptime: "10s",
            restart_delay: 4000,
            watch: false,
            ignore_watch: ["node_modules", "logs"],
        },

        // Cron Worker Process - handles all scheduled cron jobs
        {
            name: "gloo-cron",
            script: "./apps/api/dist/workers/cron-worker.js",
            instances: 1,
            exec_mode: "fork",
            env: {
                NODE_ENV: "production",
            },
            env_production: {
                NODE_ENV: "production",
            },
            max_memory_restart: "256M",
            error_file: "/app/logs/gloo-cron-error.log",
            out_file: "/app/logs/gloo-cron-out.log",
            log_file: "/app/logs/gloo-cron-combined.log",
            merge_logs: true,
            time: true,
            kill_timeout: 5000,
            max_restarts: 10,
            min_uptime: "10s",
            restart_delay: 4000,
            watch: false,
            ignore_watch: ["node_modules", "logs"],
        },
    ],
};
