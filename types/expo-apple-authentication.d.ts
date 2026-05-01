declare module 'expo-apple-authentication' {
  export const AppleAuthenticationScope: {
    FULL_NAME: number;
    EMAIL: number;
  };

  export interface AppleAuthenticationCredential {
    identityToken: string | null;
    nonce?: string | null;
    email?: string | null;
    fullName?: {
      givenName?: string | null;
      familyName?: string | null;
    } | null;
  }

  export function signInAsync(options?: {
    requestedScopes?: number[];
  }): Promise<AppleAuthenticationCredential>;
}

