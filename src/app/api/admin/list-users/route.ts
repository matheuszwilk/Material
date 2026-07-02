import { NextResponse } from "next/server";
import { headers } from "next/headers";
import { auth } from "@/src/lib/auth";
import { Pool } from "pg";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@/prisma/generated/client";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const session = await auth.api.getSession({ headers: await headers() });

    if (!session || session.user.role !== "admin") {
      return NextResponse.json({ error: "Acesso não autorizado." }, { status: 403 });
    }

    const dbUser = process.env.DB_USER || "postgres";
    const pass = process.env.DB_PASS || "";
    const host = process.env.DB_HOST || "localhost";
    const port = Number(process.env.DB_PORT) || 5432;
    const nameDb = process.env.DB_NAME || "nome_do_seu_banco";

    const pool = new Pool({
      connectionString: `postgresql://${dbUser}:${pass}@${host}:${port}/${nameDb}?schema=auth`
    });
    const adapter = new PrismaPg(pool);
    const prisma = new PrismaClient({ adapter });

    const users = await prisma.user.findMany({
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        createdAt: true,
        sessions: {
          where: { expiresAt: { gt: new Date() } },
          select: { id: true }
        }
      },
      orderBy: { createdAt: "desc" },
    });

    await prisma.$disconnect();
    await pool.end();

    const usersWithStatus = users.map(user => ({
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      createdAt: user.createdAt,
      isOnline: user.sessions.length > 0
    }));

    return NextResponse.json(usersWithStatus);
  } catch (error: any) {
    return NextResponse.json({ error: error.message || "Erro interno." }, { status: 500 });
  }
}
