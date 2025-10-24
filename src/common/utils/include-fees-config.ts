export const includeUserFeesConfig = {
  where: {
    valid: true,
    validFrom: { lte: new Date() },
    validTo: { gte: new Date() },
  },
  take: 1,
}

