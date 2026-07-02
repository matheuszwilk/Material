import { NextResponse } from "next/server";
import { headers } from "next/headers";
import { auth } from "@/src/lib/auth"; // Ajuste o caminho do seu lib/auth.ts
import { Pool } from "pg";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@prisma-client/generated/client";


export async function POST(request: Request) {
  try {
    // 1. Valida a sessão de quem está fazendo a requisição no servidor
    const session = await auth.api.getSession({
      headers: await headers()
    });

    // 2. Bloqueia se não estiver logado ou se não for Administrador
    if (!session || session.user.role !== "admin") {
      return NextResponse.json({ error: "Acesso não autorizado." }, { status: 403 });
    }

    // 3. Coleta os dados do novo usuário vindos do formulário
    const { email, password, name, role } = await request.json();

    if (!email || !password || !name || !role) {
      return NextResponse.json({ error: "Todos os campos são obrigatórios." }, { status: 400 });
    }

    // 4. Cria o usuário com o motor de criptografia oficial do Better Auth
    const authResult = await auth.api.signUpEmail({
      body: { email, password, name },
    });

    if (!authResult) {
      throw new Error("Falha ao gerar o registro no Better Auth.");
    }

    // 5. Instancia o Prisma 7 para injetar a Role correta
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

    // 6. Atualiza a Role do usuário recém-criado no schema 'auth'
    await prisma.user.update({
      where: { email: email },
      data: { role: role }, // admin, manager ou user
    });

    // Desconecta os drivers de forma limpa
    await prisma.$disconnect();
    await pool.end();

    return NextResponse.json({ success: true, message: `Usuário ${email} cadastrado com sucesso!` });

  } catch (error: any) {
    // Trata erro de e-mail já existente na base de dados
    if (error.message?.includes("User already exists") || error.code === "P2002") {
      return NextResponse.json({ error: "Este e-mail corporativo já está cadastrado." }, { status: 400 });
    }
    return NextResponse.json({ error: error.message || "Erro interno no servidor." }, { status: 500 });
  }
}
