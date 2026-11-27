import { Prisma } from "@prisma/client";
import { Elysia } from "elysia";
import { prisma } from "./lib/prisma";
import { itemsRoutes } from "./routes/items";

const port = Number(process.env.PORT ?? 3000);

export const app = new Elysia()
  .onError(({ code, error, set }) => {
    if (code === "VALIDATION") {
      set.status = 400;
      return {
        success: false,
        message: "Validasi input gagal",
        errors: error.all,
      };
    }

    if (code === "NOT_FOUND") {
      set.status = 404;
      return {
        success: false,
        message: "Endpoint tidak ditemukan",
      };
    }

    if (error instanceof Prisma.PrismaClientKnownRequestError) {
      const prismaError = error as Prisma.PrismaClientKnownRequestError;
      if (prismaError.code === "P2025") {
        set.status = 404;
        return {
          success: false,
          message: "Data tidak ditemukan",
        };
      }

      if (prismaError.code === "P2002") {
        set.status = 409;
        return {
          success: false,
          message: "Data duplikat sudah ada",
        };
      }
    }

    console.error("Unhandled error:", error);
    set.status = 500;
    return {
      success: false,
      message: "Terjadi kesalahan pada server",
    };
  })
  .get("/health", async ({ set }) => {
    try {
      await prisma.$queryRaw`SELECT 1`;
      return {
        success: true,
        message: "Service dan database sehat",
        data: {
          status: "ok",
          database: "connected",
        },
      };
    } catch (error) {
      console.error("Health check failed:", error);
      set.status = 503;
      return {
        success: false,
        message: "Koneksi database gagal",
      };
    }
  })
  .use(itemsRoutes)
  .listen(port);

console.log(`Server berjalan di http://localhost:${app.server?.port}`);
