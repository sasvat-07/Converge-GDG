package dev.converge.api.project;

import dev.converge.api.project.ProjectDtos.ExploreSort;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import org.springframework.jdbc.core.namedparam.NamedParameterJdbcTemplate;
import org.springframework.stereotype.Repository;

/**
 * Explore search over public projects. Built as SQL so it can use Postgres array functions for
 * case-insensitive skill and domain filters; only the conditions actually requested are added.
 */
@Repository
public class ProjectSearch {

  private final NamedParameterJdbcTemplate jdbc;

  public ProjectSearch(NamedParameterJdbcTemplate jdbc) {
    this.jdbc = jdbc;
  }

  public record Criteria(
      String query,
      ProjectType type,
      String skill,
      String domain,
      ProjectStatus status,
      ExploreSort sort) {}

  public record Result(List<Long> ids, long total) {}

  public Result search(Criteria c, int page, int size) {
    StringBuilder where = new StringBuilder(" where p.visibility = 'PUBLIC'");
    Map<String, Object> params = new HashMap<>();
    if (c.status() != null) {
      where.append(" and p.status = :status");
      params.put("status", c.status().name());
    } else {
      where.append(" and p.status <> 'ARCHIVED'");
    }
    if (c.type() != null) {
      where.append(" and p.project_type = :type");
      params.put("type", c.type().name());
    }
    if (c.query() != null) {
      where.append(
          " and (p.title ilike :q escape '\\' or p.description ilike :q escape '\\'"
              + " or exists (select 1 from unnest(p.required_skills || p.preferred_technologies) s"
              + " where s ilike :q escape '\\'))");
      params.put("q", "%" + escapeLike(c.query()) + "%");
    }
    if (c.skill() != null) {
      where.append(
          " and exists (select 1 from unnest(p.required_skills || p.preferred_technologies) s"
              + " where lower(s) = lower(:skill))");
      params.put("skill", c.skill());
    }
    if (c.domain() != null) {
      where.append(" and exists (select 1 from unnest(p.domains) d where lower(d) = lower(:domain))");
      params.put("domain", c.domain());
    }
    String order =
        switch (c.sort() == null ? ExploreSort.NEWEST : c.sort()) {
          case NEWEST -> " order by p.created_at desc, p.id desc";
          case OLDEST -> " order by p.created_at asc, p.id asc";
          case TITLE -> " order by lower(p.title) asc, p.id asc";
        };
    Long total = jdbc.queryForObject("select count(*) from projects p" + where, params, Long.class);
    params.put("limit", size);
    params.put("offset", (long) page * size);
    List<Long> ids =
        new ArrayList<>(
            jdbc.queryForList(
                "select p.id from projects p" + where + order + " limit :limit offset :offset",
                params,
                Long.class));
    return new Result(ids, total == null ? 0 : total);
  }

  /** Member counts for many projects in one query. */
  public Map<Long, Integer> memberCounts(List<Long> projectIds) {
    Map<Long, Integer> out = new HashMap<>();
    if (projectIds.isEmpty()) return out;
    jdbc.query(
        "select project_id, count(*) as n from project_members where project_id in (:ids) group by project_id",
        Map.of("ids", projectIds),
        rs -> {
          out.put(rs.getLong("project_id"), rs.getInt("n"));
        });
    return out;
  }

  static String escapeLike(String s) {
    return s.replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_");
  }
}
