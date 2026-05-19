import {
    DeleteObjectCommand,
    GetObjectCommand,
    HeadObjectCommand,
    PutObjectCommand,
    S3Client,
} from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { API_ENV } from "@gloo-work-portal/env/api";

const {
    S3_ACCESS_KEY_ID,
    S3_SECRET_ACCESS_KEY,
    S3_ENDPOINT,
    S3_BUCKET,
    S3_REGION,
} = API_ENV;

// CDN hostname for public objects. Hardcoded per env because the hostnames are
// settled (cdn.gloo.work / cdn-dev.gloo.work) and pushing them through env is
// just a footgun — a missing or typo'd value silently bakes broken URLs into
// the description HTML. Edit here if a new env (e.g. real `preview`) needs its
// own CDN.
const PUBLIC_CDN_URL =
    API_ENV.API_ENV === "production"
        ? "https://cdn.gloo.work"
        : "https://cdn-dev.gloo.work";

const s3Client = new S3Client({
    region: S3_REGION,
    endpoint: S3_ENDPOINT,
    credentials: {
        accessKeyId: S3_ACCESS_KEY_ID,
        secretAccessKey: S3_SECRET_ACCESS_KEY,
    },
});

export class Storage {
    private client: S3Client;
    private bucket: string;

    constructor() {
        this.client = s3Client;
        this.bucket = S3_BUCKET;
    }

    private getKey(key: string, isPublic: boolean) {
        return isPublic ? `public/${key}` : `private/${key}`;
    }

    async getUploadUrl(args: {
        key: string;
        contentType: string;
        isPublic: boolean;
        expiresInSeconds?: number;
    }) {
        const key = this.getKey(args.key, args.isPublic);

        const command = new PutObjectCommand({
            Bucket: this.bucket,
            Key: key,
            ContentType: args.contentType,
        });

        return getSignedUrl(this.client, command, {
            expiresIn: args.expiresInSeconds ?? 60 * 60,
        });
    }

    async getFileUrl(args: { key: string; isPublic: boolean }) {
        if (args.isPublic) {
            return `${PUBLIC_CDN_URL}/${this.getKey(args.key, args.isPublic)}`;
        }

        const command = new GetObjectCommand({
            Bucket: this.bucket,
            Key: this.getKey(args.key, args.isPublic),
        });

        return getSignedUrl(this.client, command, { expiresIn: 3600 });
    }

    async getSignedReadUrl(key: string, isPublic: boolean) {
        const fullKey = this.getKey(key, isPublic);
        const command = new GetObjectCommand({
            Bucket: this.bucket,
            Key: fullKey,
        });
        return getSignedUrl(this.client, command, { expiresIn: 3600 });
    }

    async deleteFile(args: { key: string; isPublic: boolean }) {
        const command = new DeleteObjectCommand({
            Bucket: this.bucket,
            Key: this.getKey(args.key, args.isPublic),
        });

        return this.client.send(command);
    }

    async doesFileExist(args: { key: string; isPublic: boolean }) {
        const command = new HeadObjectCommand({
            Bucket: this.bucket,
            Key: this.getKey(args.key, args.isPublic),
        });

        try {
            await this.client.send(command);
            return true;
        } catch (error: unknown) {
            if (error instanceof Error && error.name === "NotFound") {
                return false;
            }
            throw error;
        }
    }
}

export const storage = new Storage();
