import express from "express";
import dotenv from "dotenv";
import {  Request, Response } from "express";
import { morganMiddleware } from "./utils/morgan";
import router from "./modules/routes/routes";
import { connectRedis } from "./config/redis";

dotenv.config();

const app = express();

app.use(express.json());
app.use(morganMiddleware);

app.use("/api", router);

app.get("/", (req, res) => {
  res.send("API Running 🚀");
});

app.get("/health", (req: Request, res: Response) => {
  res.status(200).json({
    status: "OK",
    message: "Server is healthy",
    timestamp: new Date(),
  });
});

const PORT = process.env.PORT || 3000;

async function startServer() {
  await connectRedis();

  app.listen(PORT, () => {
    console.log("Server running on port 3000");
  });
}

startServer();