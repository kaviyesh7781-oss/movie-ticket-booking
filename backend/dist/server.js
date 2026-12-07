"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const app_1 = require("./app");
const database_1 = require("./config/database");
const env_1 = require("./config/env");
async function main() {
    await (0, database_1.connectDatabase)();
    const app = (0, app_1.createApp)();
    const server = app.listen(env_1.env.PORT, () => {
        // eslint-disable-next-line no-console
        console.log(`NEXTROW API listening on http://localhost:${env_1.env.PORT}`);
        // eslint-disable-next-line no-console
        console.log(`Swagger docs: http://localhost:${env_1.env.PORT}/api/docs`);
        // eslint-disable-next-line no-console
        console.log(`Payment provider: ${env_1.env.razorpayEnabled ? 'Razorpay (test credentials)' : 'mock'}`);
    });
    const shutdown = async (signal) => {
        // eslint-disable-next-line no-console
        console.log(`\n${signal} received. Shutting down gracefully...`);
        server.close(async () => {
            await (0, database_1.disconnectDatabase)();
            process.exit(0);
        });
        setTimeout(() => process.exit(1), 10000).unref();
    };
    process.on('SIGINT', () => void shutdown('SIGINT'));
    process.on('SIGTERM', () => void shutdown('SIGTERM'));
}
main().catch(async (error) => {
    // eslint-disable-next-line no-console
    console.error('Failed to start server:', error);
    await (0, database_1.disconnectDatabase)().catch(() => undefined);
    process.exit(1);
});
//# sourceMappingURL=server.js.map