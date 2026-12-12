import jwt from "jsonwebtoken";
import { jwtDecode } from "jwt-decode";
import CredentialsProvider from "next-auth/providers/credentials";
import GoogleProvider from "next-auth/providers/google";

const API_BASE =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000/api/v1";

// The backend rotates the refresh token on every refresh and treats reuse of an
// old one as theft (the whole session is revoked). Concurrent session reads in
// this server process must therefore share one refresh call, and a request that
// arrives a little later with the same old token must get the same new tokens.
const REFRESH_RESULT_REUSE_MS = 30 * 1000;
const refreshesByToken = new Map();

const requestTokenRefresh = async (refreshToken) => {
  const res = await fetch(`${API_BASE}/customer/auth/refresh`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ refreshToken }),
  });
  const data = await res.json().catch(() => ({}));

  if (res.status === 409) return { kind: "in_progress" };
  if (!res.ok || !data.accessToken || !data.refreshToken) {
    return { kind: "failed" };
  }

  return {
    kind: "refreshed",
    accessToken: data.accessToken,
    refreshToken: data.refreshToken,
    accessTokenExpires: jwtDecode(data.accessToken).exp * 1000,
  };
};

const sharedTokenRefresh = (refreshToken) => {
  const now = Date.now();
  for (const [key, entry] of refreshesByToken) {
    if (entry.expiresAt <= now) refreshesByToken.delete(key);
  }

  const existing = refreshesByToken.get(refreshToken);
  if (existing) return existing.promise;

  const promise = requestTokenRefresh(refreshToken).catch(() => ({
    kind: "failed",
  }));
  refreshesByToken.set(refreshToken, {
    promise,
    expiresAt: now + REFRESH_RESULT_REUSE_MS,
  });
  return promise;
};

async function refreshAccessToken(token) {
  if (!token.refreshToken) {
    return { ...token, error: "RefreshAccessTokenError" };
  }

  const result = await sharedTokenRefresh(token.refreshToken);

  if (result.kind === "refreshed") {
    return {
      ...token,
      accessToken: result.accessToken,
      refreshToken: result.refreshToken,
      accessTokenExpires: result.accessTokenExpires,
      error: undefined,
    };
  }

  if (result.kind === "in_progress") {
    // Another server instance or tab already rotated this token. Keep the
    // session and let the next read pick up the cookie holding the new tokens.
    return token;
  }

  console.error("Authentication token refresh failed.");
  return { ...token, error: "RefreshAccessTokenError" };
}

export const authOptions = {
  providers: [
    CredentialsProvider({
      name: "OTP",
      credentials: {
        mobile: {},
        email: {},
        otp: {},
      },

      async authorize(credentials) {
        try {
          const { mobile, email, otp } = credentials;

          if (!otp) throw new Error("OTP is required");

          let url = "";
          let body = {};

          if (mobile) {
            url = `${API_BASE}/customer/auth/otp/verify`;
            body = { mobile, otp };
          } else if (email) {
            url = `${API_BASE}/customer/auth/email/verify`;
            body = { email, otp };
          } else {
            throw new Error("Mobile or Email required");
          }

          const res = await fetch(url, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(body),
          });

          const data = await res.json();

          if (!res.ok) throw new Error(data.message);

          return data.data;
        } catch (err) {
          console.error("OTP authorization failed.");
          throw err;
        }
      },
    }),

    GoogleProvider({
      clientId: process.env.GOOGLE_CLIENT_ID,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET,
    }),
  ],

  session: {
    strategy: "jwt",
  },

  jwt: {
    async encode({ token, secret }) {
      return jwt.sign(token, secret);
    },
    async decode({ token, secret }) {
      return jwt.verify(token, secret);
    },
  },

  callbacks: {
    async jwt({ token, user, account }) {
      // 🔥 GOOGLE LOGIN
      if (account?.provider === "google") {
        try {
          const res = await fetch(`${API_BASE}/customer/auth/google`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              email: token.email,
              name: token.name,
              image: token.picture,
              googleId: account.providerAccountId, // 🔥 MUST
            }),
          });

          const data = await res.json();

          if (res.ok && data?.data) {
            const decoded = jwtDecode(data.data.accessToken);

            return {
              ...token,
              userId: data.data._id,
              name: data.data.name,
              email: data.data.email,
              image: data.data.avatar,
              mobile: data.data.mobile,
              profileCompleted: data.data.profileCompleted,
              profilePopupDismissed: data.data.profilePopupDismissed,
              accessToken: data.data.accessToken,
              refreshToken: data.data.refreshToken,
              accessTokenExpires: decoded.exp * 1000,
              error: undefined,
            };
          }

          // Without backend tokens this is not a usable session: mark it so the
          // client signs out instead of sending requests with no token.
          console.error("Google authentication request failed.");
          return { ...token, error: "RefreshAccessTokenError" };
        } catch {
          console.error("Google authentication failed.");
          return { ...token, error: "RefreshAccessTokenError" };
        }
      }

      // 🔹 OTP / EMAIL LOGIN
      if (user) {
        const decoded = jwtDecode(user.accessToken);

        return {
          ...token,
          userId: user._id,
          name: user.name,
          email: user.email,
          image: user.avatar,
          mobile: user.mobile,
          profileCompleted: user.profileCompleted,
          profilePopupDismissed: user.profilePopupDismissed,

          accessToken: user.accessToken,
          refreshToken: user.refreshToken,
          accessTokenExpires: decoded.exp * 1000,
          error: undefined,
        };
      }

      // A failed session stays failed: retrying with a refresh token the backend
      // already rejected cannot succeed.
      if (token.error === "RefreshAccessTokenError") {
        return token;
      }

      // 🔹 TOKEN VALID
      if (Date.now() < token.accessTokenExpires) {
        return token;
      }

      return await refreshAccessToken(token);
    },

    async session({ session, token }) {
      session.user = {
        id: token.userId,
        name: token.name, // ✅ ADD
        email: token.email, // ✅ ADD
        image: token.image, // ✅ ADD
        mobile: token.mobile,
        profileCompleted: token.profileCompleted,
        profilePopupDismissed: token.profilePopupDismissed,
      };

      session.accessToken = token.accessToken;
      session.refreshToken = token.refreshToken;
      session.error = token.error;

      return session;
    },
  },

  pages: {
    signIn: "/",
  },

  secret: process.env.NEXTAUTH_SECRET,
  trustHost: true,
};
