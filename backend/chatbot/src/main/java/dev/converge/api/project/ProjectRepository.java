package dev.converge.api.project;

import java.util.Collection;
import java.util.List;
import java.util.Optional;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface ProjectRepository extends JpaRepository<Project, Long> {

  @EntityGraph(attributePaths = "owner")
  @Query("select p from Project p where p.id = :id")
  Optional<Project> findWithOwnerById(@Param("id") Long id);

  @EntityGraph(attributePaths = "owner")
  @Query("select p from Project p where p.id in :ids")
  List<Project> findAllWithOwnerByIdIn(@Param("ids") Collection<Long> ids);

  @EntityGraph(attributePaths = "owner")
  @Query(
      value =
          """
          select p from Project p
          where exists (select 1 from ProjectMember m where m.project = p and m.user.id = :userId
                        and (:role is null or m.role = :role))
            and (:status is null or p.status = :status)
          """,
      countQuery =
          """
          select count(p) from Project p
          where exists (select 1 from ProjectMember m where m.project = p and m.user.id = :userId
                        and (:role is null or m.role = :role))
            and (:status is null or p.status = :status)
          """)
  Page<Project> findForMember(
      @Param("userId") long userId,
      @Param("role") MemberRole role,
      @Param("status") ProjectStatus status,
      Pageable pageable);

  List<Project> findAllByOwnerId(Long ownerId);

  @Query("select p.id from Project p")
  List<Long> findAllIds();

  /** Hard delete; members and requests go with it (ON DELETE CASCADE). */
  @org.springframework.data.jpa.repository.Modifying(clearAutomatically = true, flushAutomatically = true)
  @Query(value = "delete from projects where id = :id", nativeQuery = true)
  void hardDelete(@Param("id") long id);
}
