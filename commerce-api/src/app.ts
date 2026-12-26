import express from "express";
import cors from "cors";
import helmet from "helmet";
import { sendSuccess } from "./utils/api-response";
import notFoundMiddleware from "./middleware/not-found-middleware";
import errorMiddleware from "./middleware/error.middleware";
import authRoutes from "./modules/auth/auth.routes";
import evalRoutes from "./modules/auth/eval.routes";
import restaurantRoutes from "./modules/restaurants/restaurant.routes";
import menuRoutes from "./modules/menu/menu.routes";
import cartRoutes from "./modules/cart/cart.routes";
import orderRoutes from "./modules/order/order.routes"
import recommendationRoutes from "./modules/recommendations/recommendation.routes";
import authMiddleware from "./middleware/auth.middleware";

const app = express();

app.use(helmet());
const allowedOrigins = [
  "https://twiggy-genie-frontend-alpha.vercel.app",
  "http://localhost:3000",
];

app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin || allowedOrigins.includes(origin)) {
        return callback(null, true);
      }

      return callback(new Error("Not allowed by CORS"));
    },
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"],
    credentials: true,
  })
);
app.use(express.json());


app.get("/api/health", (_req, res) => {
  return sendSuccess(res,"Twiggy Commerce API is running",{
      service: "commerce-api",
      status: "healthy",
    }
  );
});

app.get("/api/v1/protected-test", authMiddleware, (req, res) => {
  return sendSuccess(res, "Authentication successful", {
    userId: req.user?.id,
  });
});
app.use("/api/v1/auth", authRoutes);
app.use("/api/eval", evalRoutes);
app.use("/api/v1/restaurants", restaurantRoutes);
app.use("/api/v1/restaurants", menuRoutes);
app.use("/api/v1/cart", cartRoutes);
app.use("/api/v1/orders", orderRoutes);
app.use("/api/v1/recommendations", recommendationRoutes);


app.use(notFoundMiddleware);
app.use(errorMiddleware);

export default app;
