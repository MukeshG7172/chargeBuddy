// Prisma configuration file
// See: https://pris.ly/d/config-datasource

module.exports = {
  schema: 'prisma/schema.prisma',
  datasource: {
    url: process.env.DATABASE_URL,
  },
}

