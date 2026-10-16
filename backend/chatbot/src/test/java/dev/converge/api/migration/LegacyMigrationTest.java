package dev.converge.api.migration;

import static org.assertj.core.api.Assertions.assertThat;

import java.nio.file.Files;
import java.nio.file.Path;
import java.sql.Connection;
import java.sql.DriverManager;
import java.sql.Statement;
import java.util.List;
import java.util.Map;
import org.flywaydb.core.Flyway;
import org.junit.jupiter.api.AfterAll;
import org.junit.jupiter.api.BeforeAll;
import org.junit.jupiter.api.Test;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.datasource.SingleConnectionDataSource;
import org.testcontainers.postgresql.PostgreSQLContainer;

/**
 * Restores a database exactly as the old API left it (including the duplicate rating prompts and
 * CSV quirks it produced), then runs the real migrations the way production does: baseline at V1,
 * apply V2.
 */
class LegacyMigrationTest {

  static final PostgreSQLContainer DB = new PostgreSQLContainer("postgres:16-alpine");
  static JdbcTemplate jdbc;

  @BeforeAll
  static void migrateLegacySnapshot() throws Exception {
    DB.start();
    String dump = Files.readString(Path.of("src/test/resources/db/legacy-seed.sql"));
    // pg_dump COPY blocks are psql syntax; replay them through psql inside the container.
    Path tmp = Files.createTempFile("legacy", ".sql");
    Files.writeString(tmp, dump);
    DB.copyFileToContainer(org.testcontainers.utility.MountableFile.forHostPath(tmp), "/tmp/legacy.sql");
    var result =
        DB.execInContainer("psql", "-v", "ON_ERROR_STOP=1", "-q", "-U", DB.getUsername(), "-d", DB.getDatabaseName(), "-f", "/tmp/legacy.sql");
    assertThat(result.getExitCode()).as(result.getStderr()).isZero();

    Flyway.configure()
        .dataSource(DB.getJdbcUrl(), DB.getUsername(), DB.getPassword())
        .locations("classpath:db/migration")
        .baselineOnMigrate(true)
        .baselineVersion("1")
        .load()
        .migrate();

    Connection connection = DriverManager.getConnection(DB.getJdbcUrl(), DB.getUsername(), DB.getPassword());
    jdbc = new JdbcTemplate(new SingleConnectionDataSource(connection, true));
  }

  @AfterAll
  static void stop() {
    DB.stop();
  }

  @Test
  void accountsAndProfilesAreLinkedByIdAndKeepTheirIds() {
    List<Map<String, Object>> users = jdbc.queryForList("select id, email, role from users order by id");
    assertThat(users).extracting(u -> u.get("email")).containsExactly("alice@snu.edu.in", "bob@snu.edu.in", "carol@snu.edu.in");
    assertThat(users).extracting(u -> u.get("role")).containsOnly("USER");
    // Profile ids are the ML service's resume ids, so they must not change.
    assertThat(jdbc.queryForList("select id from profiles order by id", Long.class)).containsExactly(1L, 2L, 3L);
    assertThat(jdbc.queryForObject("select count(*) from user_settings", Long.class)).isEqualTo(3L);
  }

  @Test
  void parseStateIsDerivedAndLlmReputationIsDropped() {
    Map<String, Object> alice = jdbc.queryForMap("select parse_status, parsed_resume::text as resume from profiles where id = 1");
    assertThat(alice.get("parse_status")).isEqualTo("PARSED");
    assertThat((String) alice.get("resume")).contains("programming_languages").doesNotContain("reputation_signals");
    assertThat(jdbc.queryForObject("select parse_status from profiles where id = 2", String.class)).isEqualTo("FAILED");
    assertThat(jdbc.queryForObject("select parse_status from profiles where id = 3", String.class)).isEqualTo("NONE");
    assertThat(jdbc.queryForObject("select availability from profiles where id = 1", String.class)).isEqualTo("HIGH");
  }

  @Test
  void resumePdfsMoveToTheirOwnTable() {
    assertThat(jdbc.queryForObject("select count(*) from resume_files", Long.class)).isEqualTo(1L);
    assertThat(jdbc.queryForObject("select profile_id from resume_files", Long.class)).isEqualTo(2L);
    assertThat(jdbc.queryForObject(
            "select count(*) from information_schema.columns where table_name = 'profiles' and column_name = 'resume_pdf'",
            Long.class))
        .isZero();
  }

  @Test
  void projectsGetEnumsArraysAndOwners() {
    List<Map<String, Object>> projects =
        jdbc.queryForList("select id, project_type, visibility, status, array_to_string(required_skills, '|') as skills from projects order by id");
    assertThat(projects.get(0)).containsEntry("project_type", "SOFTWARE_DEVELOPMENT").containsEntry("status", "COMPLETED")
        .containsEntry("skills", "React|Java|AI|ML");
    assertThat(projects.get(1)).containsEntry("project_type", "DATA_SCIENCE").containsEntry("visibility", "PRIVATE");
    // "Public " (with a trailing space) was invisible before; it is public now.
    assertThat(projects.get(2)).containsEntry("visibility", "PUBLIC").containsEntry("skills", "Kotlin|Flutter");
    assertThat(jdbc.queryForObject("select count(*) from project_members where role = 'OWNER'", Long.class)).isEqualTo(3L);
  }

  @Test
  void duplicateRatingPromptsCollapseAndInvitesKeepTheirState() {
    assertThat(jdbc.queryForObject("select count(*) from team_requests where type = 'RATING'", Long.class)).isEqualTo(2L);
    assertThat(jdbc.queryForObject("select count(*) from team_requests where type = 'INVITE' and status = 'PENDING'", Long.class))
        .isEqualTo(1L);
    assertThat(jdbc.queryForObject("select count(*) from ml_sync_tasks where processed_at is null", Long.class)).isEqualTo(4L);
  }

  @Test
  void migrationIsRecordedAsVersion2() {
    try (Connection c = DriverManager.getConnection(DB.getJdbcUrl(), DB.getUsername(), DB.getPassword());
        Statement s = c.createStatement()) {
      var rs = s.executeQuery("select max(version) from flyway_schema_history where success");
      rs.next();
      assertThat(rs.getString(1)).isEqualTo("2");
    } catch (Exception e) {
      throw new AssertionError(e);
    }
  }
}
