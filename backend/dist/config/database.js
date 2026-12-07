"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.prisma = void 0;
exports.connectDatabase = connectDatabase;
exports.disconnectDatabase = disconnectDatabase;
const client_1 = require("@prisma/client");
const env_1 = require("./env");
exports.prisma = global.__nextrowPrisma ??
    new client_1.PrismaClient({
        log: env_1.env.isProduction ? ['error'] : ['error', 'warn'],
        datasources: { db: { url: env_1.env.DATABASE_URL } },
    });
if (!env_1.env.isProduction)
    global.__nextrowPrisma = exports.prisma;
async function connectDatabase() {
    await exports.prisma.$connect();
}
async function disconnectDatabase() {
    await exports.prisma.$disconnect();
}
//# sourceMappingURL=database.js.map