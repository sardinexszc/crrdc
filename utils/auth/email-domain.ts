export const CLSU_EMAIL_DOMAIN = "clsu.edu.ph";

export const normalizeEmail = (value: string) => value.trim().toLowerCase();

export const isClsuEmail = (value?: string | null) => {
  const email = normalizeEmail(String(value || ""));
  return email.endsWith(`@${CLSU_EMAIL_DOMAIN}`);
};

export const getClsuEmailError = () => `Please use your official @${CLSU_EMAIL_DOMAIN} email address.`;
