// Prisma configuration file
// See: https://pris.ly/d/config-datasource

export default {
  schema: 'prisma/schema.prisma',
  datasource: {
    url: process.env.DATABASE_URL,
  },
}

