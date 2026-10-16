package dev.converge.api.project;

import java.util.Collection;
import java.util.List;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface ProjectMemberRepository extends JpaRepository<ProjectMember, Long> {

  @EntityGraph(attributePaths = "user")
  List<ProjectMember> findAllByProjectIdOrderByJoinedAt(Long projectId);

  boolean existsByProjectIdAndUserId(Long projectId, Long userId);

  @Query("select m.user.id from ProjectMember m where m.project.id = :projectId")
  List<Long> findUserIdsByProjectId(@Param("projectId") Long projectId);

  /** Number of completed projects each user took part in (the reliability signal for matching). */
  @Query(
      """
      select m.user.id, count(m) from ProjectMember m
      where m.user.id in :userIds and m.project.status = dev.converge.api.project.ProjectStatus.COMPLETED
      group by m.user.id
      """)
  List<Object[]> countCompletedByUserIds(@Param("userIds") Collection<Long> userIds);

  /** True when both users are members of at least one common project. */
  @Query(
      """
      select count(a) > 0 from ProjectMember a, ProjectMember b
      where a.project = b.project and a.user.id = :userA and b.user.id = :userB
      """)
  boolean shareAnyProject(@Param("userA") long userA, @Param("userB") long userB);

  @Query("select m.project.id from ProjectMember m where m.user.id = :userId")
  List<Long> findProjectIdsByUserId(@Param("userId") Long userId);
}
