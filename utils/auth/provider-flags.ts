const parseBooleanFlag = (value: string | undefined, defaultValue: boolean) => {
  if (typeof value !== "string") {
    return defaultValue;
  }

  const normalized = value.trim().toLowerCase();
  if (["1", "true", "yes", "on"].includes(normalized)) {
    return true;
  }
  if (["0", "false", "no", "off"].includes(normalized)) {
    return false;
  }

  return defaultValue;
};

export const isGoogleAuthEnabled = () =>
  parseBooleanFlag(process.env.NEXT_PUBLIC_ENABLE_GOOGLE_AUTH, false);

export const isMagicLinkAuthEnabled = () =>
  parseBooleanFlag(process.env.NEXT_PUBLIC_ENABLE_MAGIC_LINK_AUTH, true);
