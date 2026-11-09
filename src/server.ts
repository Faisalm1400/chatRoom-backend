import { createServer } from "http";

import app from "./app";
import config from "./config";
import { startJobs } from "./jobs";
import { prisma } from "./lib/prisma";
import { createSocketServer } from "./socket/socket.server";
import { registerSocketEvents } from "./socket/events/socket.events";
import { createRouter } from "./routes/router";

const PORT = config.port;

async function main() {
  try {
    await prisma.$connect();

    console.log(
      "Connected to the database successfully.",
    );

    const httpServer = createServer(app);

    const io = createSocketServer(httpServer);

    registerSocketEvents(io);

    // REST API routes
    app.use(createRouter(io));

    httpServer.listen(PORT, () => {
      console.log(
        `Server is running on port: ${PORT}`,
      );

      startJobs();
    });

    // Graceful shutdown
    const shutdown = async (
      signal: string,
    ) => {
      console.log(
        `${signal} received. Shutting down...`,
      );

      httpServer.close(async () => {
        try {
          await prisma.$disconnect();

          console.log(
            "Database disconnected.",
          );

          console.log(
            "Server shut down successfully.",
          );

          process.exit(0);
        } catch (error) {
          console.error(
            "Error during shutdown:",
            error,
          );

          process.exit(1);
        }
      });
    };

    process.on("SIGINT", () => {
      shutdown("SIGINT");
    });

    process.on("SIGTERM", () => {
      shutdown("SIGTERM");
    });
  } catch (error) {
    console.error(
      "Error starting the server:",
      error,
    );

    await prisma.$disconnect();

    process.exit(1);
  }
}

main();
