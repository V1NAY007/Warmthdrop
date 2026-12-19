export interface CognitoConfig {
  region: string;
  userPoolId: string;
  clientId: string;
  configured: boolean;
}

export interface AuthSession {
  email: string;
  idToken: string;
}

export function getCognitoConfig(): CognitoConfig {
  const region = import.meta.env.VITE_COGNITO_REGION || 'us-east-1';
  const userPoolId = import.meta.env.VITE_COGNITO_USER_POOL_ID?.trim() || '';
  const clientId = import.meta.env.VITE_COGNITO_CLIENT_ID?.trim() || '';
  return {
    region,
    userPoolId,
    clientId,
    configured: Boolean(userPoolId && clientId),
  };
}

export async function signInWithCognito(email: string, password: string): Promise<AuthSession> {
  const config = getCognitoConfig();
  if (!config.configured) {
    throw new Error('Cognito environment variables are not configured');
  }

  const endpoint = `https://cognito-idp.${config.region}.amazonaws.com/`;
  const response = await fetch(endpoint, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/x-amz-json-1.1',
      'X-Amz-Target': 'AWSCognitoIdentityProviderService.InitiateAuth',
    },
    body: JSON.stringify({
      AuthFlow: 'USER_PASSWORD_AUTH',
      ClientId: config.clientId,
      AuthParameters: {
        USERNAME: email,
        PASSWORD: password,
      },
    }),
  });

  const data = (await response.json()) as {
    AuthenticationResult?: { IdToken?: string };
    message?: string;
  };

  if (!response.ok || !data.AuthenticationResult?.IdToken) {
    throw new Error(data.message || 'Sign-in failed. Check your email and password.');
  }

  return {
    email,
    idToken: data.AuthenticationResult.IdToken,
  };
}
