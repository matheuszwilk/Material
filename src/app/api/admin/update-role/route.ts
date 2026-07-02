import { NextResponse } from "next/server";
import { headers } from "next/headers";
import { auth } from "@/src/lib/auth";
import { Pool } from "pg";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@/prisma/generated/client";

export async function PUT(request: Request) {
  try {
    // 1. Valida se o requisitante está logado e é administrador
    const session = await auth.api.getSession({ headers: await headers() });
    if (!session || session.user.role !== "admin") {
      return NextResponse.json({ error: "Acesso não autorizado." }, { status: 403 });
    }

    const { userId, newRole } = await request.json();
    if (!userId || !newRole) {
      return NextResponse.json({ error: "Parâmetros ausentes." }, { status: 400 });
    }

    // Evita que o administrador rebaixe a si próprio por acidente
    if (userId === session.user.id) {
      return NextResponse.json({ error: "Operação abortada. Você não pode alterar seu próprio perfil." }, { status: 400 });
    }

    // 2. Inicializa o cliente do Prisma 7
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

    // 3. Grava o novo perfil no PostgreSQL corporativo
    await prisma.user.update({
      where: { id: userId },
      data: { role: newRole }
    });

    await prisma.$disconnect();
    await pool.end();

    return NextResponse.json({ success: true, message: "Perfil corporativo atualizado." });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || "Falha interna do servidor." }, { status: 500 });
  }
}
