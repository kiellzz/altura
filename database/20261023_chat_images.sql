-- Imagens privadas nas conversas, armazenadas no mesmo Object Storage do feed.

begin;

alter table public.mensagem
  alter column conteudo drop not null,
  add column if not exists imagem_chave varchar(500);

alter table public.mensagem
  drop constraint if exists mensagem_conteudo_tamanho,
  drop constraint if exists mensagem_conteudo_ou_imagem;

alter table public.mensagem
  add constraint mensagem_conteudo_tamanho check (
    conteudo is null or char_length(btrim(conteudo)) between 1 and 1000
  ),
  add constraint mensagem_conteudo_ou_imagem check (
    conteudo is not null or imagem_chave is not null
  );

comment on column public.mensagem.imagem_chave is
  'Chave da imagem privada e comprimida enviada na conversa.';

commit;
