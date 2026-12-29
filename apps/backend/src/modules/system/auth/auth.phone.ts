// Store Vietnamese mobile numbers consistently for login and future SMS recovery.
export function normalizePhone(value: string): string {
    const compact = value.replace(/[\s()-]/g, "");
    if (compact.startsWith("+84")) return `0${compact.slice(3)}`;
    if (compact.startsWith("0084")) return `0${compact.slice(4)}`;
    return compact;
}
