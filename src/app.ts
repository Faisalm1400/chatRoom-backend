import express, {
  Application,
  Request,
  Response,
} from "express";
import cors from "cors";

const app: Application = express();

app.use((req, res, next) => {
  console.log("[REQUEST]", req.method, req.url);
  console.log("[ORIGIN]", req.headers.origin);
  next();
});

app.use(
  cors({
    origin: true,
    credentials: true,
  }),
);

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.use(
  (req: Request, res: Response, next) => {
    console.log(`${req.method} ${req.url}`);
    console.log(
      `${res.statusCode} ${res.statusMessage}`,
    );
    next();
  },
);

app.get("/", (req: Request, res: Response) => {
  res.send("Hello World!");
});

export default app;