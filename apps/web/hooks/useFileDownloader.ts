"use client";

import { useCallback } from "react";

export function useFileDownloader() {
    const downloadFile = useCallback((url: string, filename = "download") => {
        if (typeof window === "undefined") return;

        try {
            const anchor = document.createElement("a");
            anchor.href = url;
            anchor.setAttribute("download", filename);
            anchor.setAttribute("target", "_blank");

            // Ensure it's a real download by triggering blob fetch
            fetch(url)
                .then((res) => res.blob())
                .then((blob) => {
                    const objectUrl = URL.createObjectURL(blob);
                    anchor.href = objectUrl;
                    document.body.appendChild(anchor);
                    anchor.click();
                    anchor.remove();
                    URL.revokeObjectURL(objectUrl); // cleanup
                })
                .catch((err) => {
                    console.error("Failed to download file:", err);
                });
        } catch (error) {
            console.error("Download error:", error);
        }
    }, []);

    return { downloadFile };
}
