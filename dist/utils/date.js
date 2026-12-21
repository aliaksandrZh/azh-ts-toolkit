export const resolveDate = (date) => {
    if (!date)
        return null;
    if (date instanceof Date)
        return date;
    const resolved = new Date(date);
    return Number.isNaN(resolved.getTime()) ? null : resolved;
};
