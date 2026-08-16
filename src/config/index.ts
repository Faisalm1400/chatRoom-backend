import dotenv from "dotenv";
import { StringValue } from "ms";
import path from "path";

dotenv.config({
  path: path.join(process.cwd(), ".env"),
});

const config = {
  port: Number(process.env.PORT) || 8000,

  database_url: process.env.DATABASE_URL!,

  app_url: process.env.APP_URL!,

  bcrypt_salt_rounds:
    Number(process.env.BCRYPT_SALT_ROUNDS) || 12,

  jwt_access_secret:
    process.env.JWT_ACCESS_SECRET!,

  jwt_refresh_secret:
    process.env.JWT_REFRESH_SECRET!,

  jwt_access_expires_in:
    process.env.JWT_ACCESS_EXPIRES_IN || "15m" as StringValue,

  jwt_refresh_expires_in:
    process.env.JWT_REFRESH_EXPIRES_IN || "30d" as StringValue,
};

export default config;