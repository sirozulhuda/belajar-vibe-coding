import { Elysia, t } from "elysia";
import { prisma } from "../lib/prisma";

const createItemBodySchema = t.Object({
  name: t.String({ minLength: 1, maxLength: 150 }),
  description: t.Optional(t.String()),
  price: t.Optional(t.Integer({ minimum: 0 })),
});

const updateItemBodySchema = t.Object({
  name: t.Optional(t.String({ minLength: 1, maxLength: 150 })),
  description: t.Optional(t.Nullable(t.String())),
  price: t.Optional(t.Integer({ minimum: 0 })),
});

function parseId(rawId: string): number | null {
  const id = Number(rawId);
  return Number.isInteger(id) && id >= 1 ? id : null;
}

export const itemsRoutes = new Elysia({ prefix: "/api/items" })
  .get("/", async () => {
    const items = await prisma.item.findMany({
      orderBy: { createdAt: "desc" },
    });

    return {
      success: true,
      message: "Daftar item berhasil diambil",
      data: items,
    };
  })
  .get("/:id", async ({ params, set }) => {
    const id = parseId(params.id);
    if (!id) {
      set.status = 400;
      return {
        success: false,
        message: "ID harus berupa angka bulat positif",
      };
    }

    const item = await prisma.item.findUnique({
      where: { id },
    });

    if (!item) {
      set.status = 404;
      return {
        success: false,
        message: "Item tidak ditemukan",
      };
    }

    return {
      success: true,
      message: "Detail item berhasil diambil",
      data: item,
    };
  })
  .post(
    "/",
    async ({ body, set }) => {
      const item = await prisma.item.create({
        data: {
          name: body.name,
          description: body.description,
          price: body.price ?? 0,
        },
      });

      set.status = 201;
      return {
        success: true,
        message: "Item berhasil dibuat",
        data: item,
      };
    },
    { body: createItemBodySchema }
  )
  .patch(
    "/:id",
    async ({ params, body, set }) => {
      const id = parseId(params.id);
      if (!id) {
        set.status = 400;
        return {
          success: false,
          message: "ID harus berupa angka bulat positif",
        };
      }

      try {
        const item = await prisma.item.update({
          where: { id },
          data: body,
        });

        return {
          success: true,
          message: "Item berhasil diperbarui",
          data: item,
        };
      } catch (error: any) {
        if (error?.code === "P2025") {
          set.status = 404;
          return {
            success: false,
            message: "Item tidak ditemukan",
          };
        }
        throw error;
      }
    },
    {
      body: updateItemBodySchema,
    }
  )
  .delete("/:id", async ({ params, set }) => {
    const id = parseId(params.id);
    if (!id) {
      set.status = 400;
      return {
        success: false,
        message: "ID harus berupa angka bulat positif",
      };
    }

    try {
      const item = await prisma.item.delete({
        where: { id },
      });

      return {
        success: true,
        message: "Item berhasil dihapus",
        data: item,
      };
    } catch (error: any) {
      if (error?.code === "P2025") {
        set.status = 404;
        return {
          success: false,
          message: "Item tidak ditemukan",
        };
      }
      throw error;
    }
  });