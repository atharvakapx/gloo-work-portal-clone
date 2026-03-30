import { API_ENV } from "@gloo-work-portal/env/api";
import * as crypto from "crypto";

const ENCRYPTION_ALGORITHM = "aes-256-cbc";
const IV_LENGTH = 16;
const HMAC_ALGORITHM = "sha256";
const ENCRYPTION_SECRET = API_ENV.ENCRYPTION_SECRET;

function deriveKey(secret: string): Buffer {
    return crypto.scryptSync(secret, "salt", 32);
}

export function encryptKey(token: string): string {
    const iv = crypto.randomBytes(IV_LENGTH);
    const key = deriveKey(ENCRYPTION_SECRET);
    const cipher = crypto.createCipheriv(ENCRYPTION_ALGORITHM, key, iv);
    const encrypted = Buffer.concat([cipher.update(token), cipher.final()]);

    // Generate HMAC
    const hmac = crypto.createHmac(HMAC_ALGORITHM, key);
    hmac.update(iv);
    hmac.update(encrypted);
    const hmacDigest = hmac.digest("hex");

    return `${iv.toString("hex")}:${encrypted.toString("hex")}:${hmacDigest}`;
}

export function decryptKey(encryptedToken: string): string {
    if (!encryptedToken) return "";

    const [ivHex, encryptedHex, hmacDigest] = encryptedToken.split(":");
    if (!ivHex || !encryptedHex || !hmacDigest) {
        throw new Error("Invalid token format");
    }

    const iv = Buffer.from(ivHex, "hex");
    const encrypted = Buffer.from(encryptedHex, "hex");
    const key = deriveKey(ENCRYPTION_SECRET);

    // Verify HMAC
    const hmac = crypto.createHmac(HMAC_ALGORITHM, key);
    hmac.update(iv);
    hmac.update(encrypted);
    const calculatedHmac = hmac.digest("hex");

    if (calculatedHmac !== hmacDigest) {
        throw new Error("Token integrity check failed");
    }

    const decipher = crypto.createDecipheriv(ENCRYPTION_ALGORITHM, key, iv);
    const decrypted = Buffer.concat([
        decipher.update(encrypted),
        decipher.final(),
    ]);
    return decrypted.toString();
}
