import app from "./app";
import config from "./config";
import { startJobs } from "./jobs";
import { prisma } from "./lib/prisma";

const PORT = config.port;

async function main() {
    try {
        await prisma.$connect();
        console.log("Connected to the database successfully.")
        app.listen(PORT,()=>{
            console.log(`Server is running on port: ${PORT}`)

            startJobs();
        })
    } catch (error) {
        console.log("Error starting the server",error);
        process.exit(1);
    }
}

main();