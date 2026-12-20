import { toNextJsHandler } from "better-auth/next-js";
import { auth } from "@/auth";

// Sign-in links, the OpenID Connect provider (authorize, token, userinfo, keys, discovery) and sign-out.
export const { GET, POST } = toNextJsHandler(auth);
