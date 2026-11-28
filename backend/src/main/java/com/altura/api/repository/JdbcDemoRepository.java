package com.altura.api.repository;

import com.altura.api.service.DemoAccounts;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.UUID;

@Repository
public class JdbcDemoRepository implements DemoRepository {
    private static final String DEMO_PAIR = """
            from public.match m
            join public.captacao c on c.id = m.captacao_id
            join public.startup s on s.id = c.startup_id
            join public.usuario su on su.id = s.usuario_id
            join public.investidor i on i.id = m.investidor_id
            join public.usuario iu on iu.id = i.usuario_id
            where su.email = ? and iu.email = ?
            """;

    private final JdbcTemplate jdbc;

    public JdbcDemoRepository(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    @Override
    public List<DemoConnection> connections() {
        return jdbc.query("select m.id, su.id as startup_usuario_id, iu.id as investidor_usuario_id " + DEMO_PAIR,
                (result, row) -> new DemoConnection(
                        result.getLong("id"),
                        result.getObject("startup_usuario_id", UUID.class),
                        result.getObject("investidor_usuario_id", UUID.class)),
                DemoAccounts.STARTUP_EMAIL, DemoAccounts.INVESTOR_EMAIL);
    }

    @Override
    public List<String> messageImageKeys() {
        return jdbc.query("""
                select msg.imagem_chave
                from public.mensagem msg
                join public.match m on m.id = msg.match_id
                join public.captacao c on c.id = m.captacao_id
                join public.startup s on s.id = c.startup_id
                join public.usuario su on su.id = s.usuario_id
                join public.investidor i on i.id = m.investidor_id
                join public.usuario iu on iu.id = i.usuario_id
                where su.email = ? and iu.email = ? and msg.imagem_chave is not null
                """, (result, row) -> result.getString("imagem_chave"),
                DemoAccounts.STARTUP_EMAIL, DemoAccounts.INVESTOR_EMAIL);
    }

    @Override
    public int resetDemoPair() {
        jdbc.update("""
                update public.captacao c
                set valor_captado = coalesce((
                  select sum(p.valor)
                  from public.proposta p
                  join public.match m on m.id = p.match_id
                  join public.investidor i on i.id = m.investidor_id
                  join public.usuario iu on iu.id = i.usuario_id
                  where m.captacao_id = c.id and p.status = 'aceita' and iu.email <> ?
                ), 0), updated_at = now()
                where c.startup_id in (
                  select s.id
                  from public.startup s
                  join public.usuario su on su.id = s.usuario_id
                  where su.email = ?
                )
                """, DemoAccounts.INVESTOR_EMAIL, DemoAccounts.STARTUP_EMAIL);

        jdbc.update("""
                delete from public.notificacao n
                where n.usuario_id in (select id from public.usuario where email in (?, ?))
                  and n.ator_usuario_id in (select id from public.usuario where email in (?, ?))
                """, DemoAccounts.STARTUP_EMAIL, DemoAccounts.INVESTOR_EMAIL,
                DemoAccounts.STARTUP_EMAIL, DemoAccounts.INVESTOR_EMAIL);

        Integer removed = jdbc.queryForObject("""
                with removidas as (
                  delete from public.match m
                  using public.captacao c, public.startup s, public.usuario su,
                        public.investidor i, public.usuario iu
                  where c.id = m.captacao_id and s.id = c.startup_id and su.id = s.usuario_id
                    and i.id = m.investidor_id and iu.id = i.usuario_id
                    and su.email = ? and iu.email = ?
                  returning m.id
                ) select count(*)::int from removidas
                """, Integer.class, DemoAccounts.STARTUP_EMAIL, DemoAccounts.INVESTOR_EMAIL);
        return removed == null ? 0 : removed;
    }
}
