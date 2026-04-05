import express from "express";
import dotenv from "dotenv";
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


const PORT = process.env.PORT || 3000;

async function startServer() {
  await connectRedis();

  app.listen(PORT, () => {
    console.log("Server running on port 3000");
  });
}

startServer();