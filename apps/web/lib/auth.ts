import { auth } from "@gloo-work-portal/auth";
import { WEB_ENV } from "@gloo-work-portal/env/web";
import {
    inferAdditionalFields,
    magicLinkClient,
} from "better-auth/client/plugins";
import { createAuthClient } from "better-auth/react";

export const { signIn, signUp, signOut, useSession } = createAuthClient({
    baseURL: `${WEB_ENV.NEXT_PUBLIC_API_URL}/auth`,
    plugins: [inferAdditionalFields<typeof auth>(), magicLinkClient()],
});
