package dev.converge.api.profile;

import java.util.Collection;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

public interface ProfileRepository extends JpaRepository<Profile, Long> {

  @EntityGraph(attributePaths = "user")
  Optional<Profile> findByUserId(Long userId);

  @EntityGraph(attributePaths = "user")
  List<Profile> findAllByUserIdIn(Collection<Long> userIds);

  @EntityGraph(attributePaths = "user")
  @Query("select p from Profile p where p.id in :ids")
  List<Profile> findAllWithUserByIdIn(Collection<Long> ids);

  @Query("select p.id from Profile p")
  List<Long> findAllIds();
}
