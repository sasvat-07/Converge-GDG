package dev.converge.api.user;

import dev.converge.api.admin.AuditLog;
import dev.converge.api.config.ConvergeProperties;
import java.util.List;
import java.util.Map;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

/**
 * Grants ADMIN to the configured e-mails ({@code converge.admin.bootstrap-emails}). Promotion only
 * happens once the account's e-mail has been verified by an identity provider (Microsoft sign-in),
 * so nobody can claim the role by registering the address with a password first. Runs at startup
 * and on every sign-in.
 */
@Component
public class AdminBootstrap implements ApplicationRunner {

  private static final Logger log = LoggerFactory.getLogger(AdminBootstrap.class);

  private final UserRepository users;
  private final ConvergeProperties.Admin config;
  private final AuditLog audit;

  public AdminBootstrap(UserRepository users, ConvergeProperties properties, AuditLog audit) {
    this.users = users;
    this.config = properties.admin();
    this.audit = audit;
  }

  @Override
  @Transactional
  public void run(ApplicationArguments args) {
    List<String> emails = config.bootstrapEmails().stream().map(e -> e.trim().toLowerCase()).toList();
    if (emails.isEmpty()) return;
    users.findAllByEmailIn(emails).forEach(this::promoteIfEligible);
  }

  public void promoteIfEligible(User user) {
    if (user.isAdmin()) return;
    boolean listed =
        config.bootstrapEmails().stream().anyMatch(e -> e.trim().equalsIgnoreCase(user.getEmail()));
    if (!listed) return;
    boolean verified = user.getAuthProvider() == AuthProvider.MICROSOFT;
    if (!verified && !config.allowUnverifiedBootstrap()) {
      log.warn(
          "Not promoting {} to ADMIN: sign in with Microsoft once to verify the e-mail "
              + "(or set converge.admin.allow-unverified-bootstrap for local development)",
          user.getEmail());
      return;
    }
    user.setRole(Role.ADMIN);
    users.save(user);
    audit.record(null, AuditLog.ADMIN_PROMOTED, Map.of("userId", user.getId(), "via", "bootstrap"));
    log.info("Promoted {} to ADMIN", user.getEmail());
  }
}
