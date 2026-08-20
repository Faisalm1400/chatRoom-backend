import express, { Application, Request, Response } from "express";
import cors from "cors";
import config from "./config";
import { router } from "./routes/router";

const app: Application = express();

app.use(
  cors({
    origin: true,
    credentials: true,
  }),
);

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.use((req: Request, res: Response, next) => {
  console.log(`${req.method} ${req.url}`);
  console.log(`${res.statusCode} ${res.statusMessage}`);
  next();
});

app.get("/", (req: Request, res: Response) => {
  res.send("Hello World!");
});

app.use(router);

export default app;
