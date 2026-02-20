const sanitize = (str: string): string => {
  // Remove control characters and limit length to prevent log injection
  return str
    .replace(/[\x00-\x1F\x7F-\x9F]/g, '')
    .slice(0, 10000);
};

export const logger = {
  info: (message: string, meta?: any) => {
    const safeMessage = sanitize(message);
    console.log(`[INFO] ${new Date().toISOString()} - ${safeMessage}`, meta ? JSON.stringify(meta) : '');
  },
  error: (message: string, error?: any) => {
    const safeMessage = sanitize(message);
    console.error(`[ERROR] ${new Date().toISOString()} - ${safeMessage}`, error || '');
  },
  warn: (message: string, meta?: any) => {
    const safeMessage = sanitize(message);
    console.warn(`[WARN] ${new Date().toISOString()} - ${safeMessage}`, meta ? JSON.stringify(meta) : '');
  }
};
