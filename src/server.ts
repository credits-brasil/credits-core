import "dotenv/config";

import Fastify, { FastifyInstance } from "fastify";
import cors from "@fastify/cors";
import cron from "node-cron";
import axios from "axios";

import { authAdminRoutes } from "./routes/auth-admin.routes";
import { authUserRoutes } from "./routes/auth-user.routes";
import { companyRoutes } from "./routes/company.routes";
import { userRoutes } from "./routes/user.routes";
import { spcRoutes } from "./routes/spc.routes";
import { adminRoutes } from "./routes/admin.routes";
import { orderRoutes } from "./routes/order.routes";
import { platformLogRoutes } from "./routes/platform-log.routes";
import { productRoutes } from "./routes/product.routes";
import { registerPlatformAudit } from "./hooks/platform-audit";
import { flushPlatformLogQueue } from "./repositories/platform-log.repository";
import { flushOrderWriteQueue } from "./repositories/order.repository";
import { flushSpcOrderSnapshotQueue } from "./repositories/spc-order-persistence.repository";
import { scheduleVerificationCodesCleanup } from "./jobs/verification-codes-cleanup.job";

const server: FastifyInstance = Fastify({
  logger: true,
  bodyLimit: 1048576000,
});

server.register(cors, {
  origin: true,
  methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
  allowedHeaders: ["Content-Type", "Authorization", "x-requested-with"],
});

registerPlatformAudit(server);

server.register(authAdminRoutes);
server.register(authUserRoutes);
server.register(companyRoutes);
server.register(userRoutes);
server.register(spcRoutes);
server.register(adminRoutes);
server.register(orderRoutes);
server.register(platformLogRoutes);
server.register(productRoutes);

server.addHook("onResponse", (_request, _reply, done) => {
  setImmediate(() => {
    void Promise.all([flushOrderWriteQueue(), flushSpcOrderSnapshotQueue()]).catch((error) => {
      server.log.error({ err: error }, "Failed to flush background persistence queues");
    });
  });

  done();
});

server.addHook("onClose", async () => {
  await flushPlatformLogQueue();
  await flushOrderWriteQueue();
  await flushSpcOrderSnapshotQueue();
});

const PORT = Number(process.env.PORT ?? 3000);

if (!Number.isInteger(PORT) || PORT <= 0 || PORT > 65535) {
  throw new Error(`Invalid server port: ${process.env.PORT}`);
}

server.get("/", () => {
  return { hello: "world" };
});

server.get("/start-server", (_, reply) => {
  return reply.code(200).send({ message: "OK!" });
});

const keepAliveUrl = process.env.KEEPALIVE_URL;

if (keepAliveUrl) {
  cron.schedule("*/1 * * * *", async () => {
    try {
      await axios.get(keepAliveUrl, { timeout: 5000 });

      console.log("⏳ Executando a cada 1 minutos:", new Date().toLocaleString());
    } catch {
      console.log("❌ Executando a cada 1 minutos:", new Date().toLocaleString());
    }
  });
}

scheduleVerificationCodesCleanup();

const start = async () => {
  try {
    server.listen({ host: "0.0.0.0", port: PORT }, (err) => {
      if (err) {
        server.log.error(err);
        process.exit(1);
      }

      // eslint-disable-next-line no-console
      console.log(`🚀 Server listening at ${PORT}`);
    });
  } catch (err) {
    server.log.error(err);
    process.exit(1);
  }
};

start();