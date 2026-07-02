import { NextRequest, NextResponse } from 'next/server';
import { S3Client, GetObjectCommand } from '@aws-sdk/client-s3';
import path from 'path';

// Inicializa o cliente configurado para o MinIO
const s3Client = new S3Client({
  endpoint: process.env.MINIO_ENDPOINT,
  region: 'us-east-1', // O MinIO exige uma região, mesmo que fictícia
  credentials: {
    accessKeyId: process.env.MINIO_ACCESS_KEY || '',
    secretAccessKey: process.env.MINIO_SECRET_KEY || '',
  },
  forcePathStyle: true, // Obrigatório para o MinIO funcionar localmente
});

const BUCKET_NAME = process.env.MINIO_BUCKET_NAME;

export async function GET(
  request: NextRequest,
  { params }: { params:Promise < { path: string[] }> }
) {
  try {
    // Limpa caracteres residuais da URL
    // 1. Aguarda a resolução dos parâmetros dinâmicos (Obrigatório no Next.js 15)
    const resolvedParams = await params;
    
    // 2. Agora você usa resolvedParams em vez de params
    const rawPath = resolvedParams.path.join('/');
    
    //const rawPath = params.path.join('/');
    const cleanPath = rawPath.replace(/{|}|"/g, '');

    console.log("🔍 BUSCANDO ARQUIVO NO MINIO:", cleanPath);

    // 1. Configura os parâmetros de busca do objeto
    const command = new GetObjectCommand({
      Bucket: BUCKET_NAME,
      //Key: cleanPath,
      Key: `imgs/${cleanPath}`, // Adiciona o prefixo da pasta que você criou
    });

    // 2. Busca o arquivo diretamente no MinIO
    const s3Response = await s3Client.send(command);

    if (!s3Response.Body) {
      return new NextResponse("Imagem vazia", { status: 404 });
    }

    // 3. Converte o stream do S3 em um Buffer legível pelo Next.js
    const byteArray = await s3Response.Body.transformToByteArray();
    const fileBuffer = Buffer.from(byteArray);

    // 4. Define o Content-Type dinamicamente com base na extensão
    const ext = path.extname(cleanPath).toLowerCase();
    const contentType = ext === '.png' ? 'image/png' : 'image/jpeg';

    // 5. Retorna a imagem com os headers de cache
    return new NextResponse(fileBuffer, {
      headers: {
        'Content-Type': contentType,
        'Cache-Control': 'public, max-age=86400', // Cache de 24h
      },
    });

  } catch (error: any) {
    // Trata erro de arquivo não encontrado (Código NoSuchKey no S3)
    if (error.name === 'NoSuchKey') {
      console.warn('Arquivo não encontrado no MinIO:',error);
      
      return new NextResponse("Imagem não encontrada", { status: 404 });
    }

    console.error('Erro na rota de imagem do MinIO:', error);
    return new NextResponse("Erro interno ao servir imagem", { status: 500 });
  }
}
