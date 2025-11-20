export type ClientEnv = {
  NEXT_PUBLIC_SUPABASE_URL: string;
  NEXT_PUBLIC_SUPABASE_ANON_KEY: string;
};

export type ServerEnv = ClientEnv & {
  SUPABASE_SERVICE_ROLE_KEY: string;
  RAZORPAY_KEY_ID: string;
  RAZORPAY_KEY_SECRET: string;
  WHATSAPP_API_TOKEN: string;
};

function loadEnv<T extends Record<string, string>>(keys: (keyof T)[]): T {
  return keys.reduce((acc, key) => {
    const value = process.env[String(key)];

    if (!value) {
      throw new Error(`Missing required environment variable: ${String(key)}`);
    }

    return { ...acc, [key]: value } as T;
  }, {} as T);
}

export const clientEnv = loadEnv<ClientEnv>([
  "NEXT_PUBLIC_SUPABASE_URL",
  "NEXT_PUBLIC_SUPABASE_ANON_KEY",
]);

export const serverEnv: ServerEnv = {
  ...clientEnv,
  ...loadEnv<Omit<ServerEnv, keyof ClientEnv>>([
    "SUPABASE_SERVICE_ROLE_KEY",
    "RAZORPAY_KEY_ID",
    "RAZORPAY_KEY_SECRET",
    "WHATSAPP_API_TOKEN",
  ]),
};
