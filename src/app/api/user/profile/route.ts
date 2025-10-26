import { auth } from "@/lib/auth";
import { PrismaClient } from "../../../../../generated/prisma";

const prisma = new PrismaClient();

export async function PATCH(req: Request) {
  const session = await auth.api.getSession({
    headers: req.headers,
  });

  if (!session?.user) {
    return new Response("Unauthorized", { status: 401 });
  }

  const { role, language } = await req.json();

  try {
    await prisma.user.update({
      where: { id: session.user.id },
      data: { role, language },
    });

    return new Response(null, { status: 204 });
  } catch (error) {
    console.error("Error updating user profile:", error);
    return new Response("Failed to update profile", { status: 500 });
  }
}
