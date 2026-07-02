import pool from '@/src/services/database/db';
import { Patrulha } from '@/src/models/patrulha';

export const patrulhaService = {
    async getAll(): Promise<Patrulha[]> {
        const { rows } = await pool.query<Patrulha>('SELECT * FROM mps_patrulha');
        return rows;
    }
};
