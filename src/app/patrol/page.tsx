// src/app/audits/page.tsx
import { pool } from '@/src/services/database/db';
import { Patrulha } from '@/src/models/patrulha';
import AuditsViewPrime from '@/src/components/AuditsViewPrime';

export default async function AuditsPage() {
  try {
    const query = 'SELECT * FROM mps_patrulha ORDER BY id desc, data_patrulha desc, organizacao, item ASC';
    const result = await pool.query(query);
    //console.log(result);
    // Converte os dados do PostgreSQL para um formato JSON plano que o Client Component aceita
    const dados: Patrulha[] = result.rows.map(row => {
      // Garante a conversão da data vinda do banco para string 'yyyy-mm-dd'
      let dataFormatada = '';
      if (row.data_patrulha) {
        const d = new Date(row.data_patrulha);
        if (!isNaN(d.getTime())) {
          dataFormatada = d.toISOString().substring(0, 10);
        }
      }

      return {
        id: row.id,
        organizacao: row.organizacao,
        item: row.item,
        qty_antes: Number(row.qty_antes),
        qty_depois: Number(row.qty_depois),
        foto_antes: row.foto_antes,
        foto_depois: row.foto_depois,
        
        // Sobrescreve a propriedade como string pura no formato yyyy-mm-dd
        data_patrulha: dataFormatada, 
        status: row.status,
        comments: row.comments
      } as unknown as Patrulha; // Força a tipagem para o seu modelo
    });

    return <AuditsViewPrime initialData={dados} />;
  } catch (error) {
    console.error("❌ Erro fatal ao carregar auditorias da página:", error);
    return (
      <div className="p-6 rounded-xl border border-status-error/30 bg-status-error/10 text-status-error uppercase font-mono text-xs">
        Erro ao carregar dados do banco de dados. Verifique o terminal.
      </div>
    );
  }
}
