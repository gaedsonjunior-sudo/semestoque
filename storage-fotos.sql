-- ============================================================
-- SEM ESTOQUE - permitir apagar foto do Storage ao baixar
-- Rode UMA VEZ no SQL Editor do projeto Sem Estoque, antes de
-- publicar a nova versão. Seguro de repetir.
-- Sem isso, o botão Baixar avisa que não conseguiu apagar a
-- foto e não marca o item, para a foto não sumir do cadastro
-- sem sair do Storage.
-- ============================================================

-- Apagar arquivo do bucket "transferencias" (o app usa a chave
-- anônima, por isso a permissão é para anon e authenticated).
DROP POLICY IF EXISTS "transferencias_delete_foto" ON storage.objects;
CREATE POLICY "transferencias_delete_foto"
  ON storage.objects FOR DELETE
  TO anon, authenticated
  USING (bucket_id = 'transferencias');

-- Conferir (tem que aparecer 1 linha com esse nome):
-- SELECT schemaname, tablename, policyname
-- FROM pg_policies
-- WHERE schemaname = 'storage' AND policyname = 'transferencias_delete_foto';
