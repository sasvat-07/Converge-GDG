package dev.converge.api.user;

import java.util.Collection;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface UserRepository extends JpaRepository<User, Long> {

  Optional<User> findByEmail(String email);

  boolean existsByEmail(String email);

  List<User> findAllByEmailIn(Collection<String> emails);

  List<User> findAllByRole(Role role);

  /** Hard delete; profiles, settings, memberships and requests go with it (ON DELETE CASCADE). */
  @org.springframework.data.jpa.repository.Modifying(clearAutomatically = true, flushAutomatically = true)
  @org.springframework.data.jpa.repository.Query(value = "delete from users where id = :id", nativeQuery = true)
  void hardDelete(@org.springframework.data.repository.query.Param("id") long id);
}
