import { NextResponse } from "next/server";
import { auth } from "@/src/lib/auth"; // Ajuste para o caminho do seu arquivo lib/auth.ts
import { Pool } from "pg";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../../../../prisma/generated/client"; // Ajuste o caminho até o cliente gerado

export async function GET() {
  try {
 // 1. Puxa os dados dinamicamente das variáveis de ambiente (.env.local)
    const adminEmail = process.env.INITIAL_ADMIN_EMAIL;
    const adminPassword = process.env.INITIAL_ADMIN_PASSWORD;
    const adminName = process.env.INITIAL_ADMIN_NAME || "Administrador Geral";
 
    // Validação de segurança caso você esqueça de preencher o arquivo .env
    if (!adminEmail || !adminPassword) {
      return NextResponse.json({ 
        success: false, 
        error: "As variáveis INITIAL_ADMIN_EMAIL ou INITIAL_ADMIN_PASSWORD não estão configuradas no arquivo .env" 
      }, { status: 400 });
    }

    // 1. Cadastra o usuário utilizando o próprio motor de hash do Better Auth
    const authResult = await auth.api.signUpEmail({
      body: {
        email: adminEmail,
        password: adminPassword,
        name: adminName
      },
    });

    if (!authResult) {
      throw new Error("Falha ao gerar credencial no Better Auth.");
    }

    // 2. Conecta ao banco via Prisma 7 para atualizar a Role para admin
    // 💡 Corrigido de 'user' para 'dbUser' para evitar o erro de redeclaração
    const dbUser = process.env.DB_USER || "postgres";
    const pass = process.env.DB_PASS || "";
    const host = process.env.DB_HOST || "localhost";
    const port = Number(process.env.DB_PORT) || 5432;
    const name = process.env.DB_NAME || "nome_do_seu_banco";

    const pool = new Pool({
      connectionString: `postgresql://${dbUser}:${pass}@${host}:${port}/${name}?schema=auth`
    });
    const adapter = new PrismaPg(pool);
    const prisma = new PrismaClient({ adapter });

    // 3. Força o perfil admin no registro criado
    await prisma.user.update({
      where: { email: adminEmail  },
      data: { role: "admin" },
    });

    await prisma.$disconnect();
    await pool.end();

    return NextResponse.json({ 
      success: true, 
      message: "Usuário Administrador (${adminEmail}) gerado com hash oficial com sucesso!" 
    });

  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
