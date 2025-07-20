import { API_ENV } from "@gloo-work-portal/env/api";
import CryptoJS from "crypto-js";

export function encrypt(text: string) {
    const encrypted = CryptoJS.AES.encrypt(
        text,
        API_ENV.ENCRYPTION_SECRET
    ).toString();

    return encrypted;
}

export function decrypt(encrypted: string) {
    const bytes = CryptoJS.AES.decrypt(encrypted, API_ENV.ENCRYPTION_SECRET);

    return bytes.toString(CryptoJS.enc.Utf8);
}
