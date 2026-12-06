-- ============================================================
-- ÍNDICES DE DESEMPENHO — rode uma vez no Supabase (SQL Editor)
-- Seguro de repetir (IF NOT EXISTS). Não altera nem apaga dados.
-- A tela Visualizar agora filtra, ordena e pagina no banco.
-- ============================================================

-- Ordenação padrão da lista (mais recentes primeiro) + desempate por id
CREATE INDEX IF NOT EXISTS idx_transf_created_id ON transferencias (created_at DESC, id);

-- Filtros e contadores (Baixados/Pendentes)
CREATE INDEX IF NOT EXISTS idx_transf_baixa_ok   ON transferencias (baixa_ok);
CREATE INDEX IF NOT EXISTS idx_transf_setor      ON transferencias (setor);

-- Buscas por parte do texto (ILIKE '%...%') em fiscal e código de barras
CREATE EXTENSION IF NOT EXISTS pg_trgm;
CREATE INDEX IF NOT EXISTS idx_transf_fiscal_trgm ON transferencias USING gin (fiscal gin_trgm_ops);
CREATE INDEX IF NOT EXISTS idx_transf_codigo_trgm ON transferencias USING gin (codigo_barras gin_trgm_ops);

-- Descrição do produto: busca pelos códigos da página (IN (...)).
-- Se já existir PRIMARY KEY/UNIQUE em produtos.codigo_barras, este índice é desnecessário.
CREATE INDEX IF NOT EXISTS idx_produtos_codigo   ON produtos (codigo_barras);
