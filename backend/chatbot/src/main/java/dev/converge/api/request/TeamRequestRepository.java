package dev.converge.api.request;

import java.util.Collection;
import java.util.List;
import java.util.Optional;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface TeamRequestRepository extends JpaRepository<TeamRequest, Long> {

  @EntityGraph(attributePaths = {"project", "requester", "target", "ratee"})
  @Query(
      value =
          """
          select r from TeamRequest r where r.target.id = :userId
            and (:status is null or r.status = :status)
            and (:type is null or r.type = :type)
          """,
      countQuery =
          """
          select count(r) from TeamRequest r where r.target.id = :userId
            and (:status is null or r.status = :status)
            and (:type is null or r.type = :type)
          """)
  Page<TeamRequest> findIncoming(
      @Param("userId") long userId,
      @Param("status") RequestStatus status,
      @Param("type") RequestType type,
      Pageable pageable);

  @EntityGraph(attributePaths = {"project", "requester", "target", "ratee"})
  @Query("select r from TeamRequest r where r.id = :id")
  Optional<TeamRequest> findDetailedById(@Param("id") Long id);

  @Query(
      """
      select r from TeamRequest r where r.project.id = :projectId and r.target.id = :targetId
        and r.type = :type and r.status = dev.converge.api.request.RequestStatus.PENDING
      """)
  Optional<TeamRequest> findPending(
      @Param("projectId") long projectId,
      @Param("targetId") long targetId,
      @Param("type") RequestType type);

  @Query(
      """
      select r.target.id from TeamRequest r where r.project.id = :projectId
        and r.type = dev.converge.api.request.RequestType.INVITE
        and r.status = dev.converge.api.request.RequestStatus.PENDING
      """)
  List<Long> findPendingInviteeIds(@Param("projectId") long projectId);

  boolean existsByProjectIdAndTypeAndTargetIdAndRateeId(
      Long projectId, RequestType type, Long targetId, Long rateeId);

  @Query(
      """
      select r.type, count(r) from TeamRequest r where r.target.id = :userId
        and r.status = dev.converge.api.request.RequestStatus.PENDING group by r.type
      """)
  List<Object[]> countPendingByType(@Param("userId") long userId);

  /** True when the two users are connected through a pending request in either direction. */
  @Query(
      """
      select count(r) > 0 from TeamRequest r
      where r.status = dev.converge.api.request.RequestStatus.PENDING
        and ((r.requester.id = :a and r.target.id = :b) or (r.requester.id = :b and r.target.id = :a))
      """)
  boolean pendingBetween(@Param("a") long a, @Param("b") long b);

  /** True when the user has a pending invite to the project (invitees may preview private projects). */
  @Query(
      """
      select count(r) > 0 from TeamRequest r where r.project.id = :projectId and r.target.id = :userId
        and r.status = dev.converge.api.request.RequestStatus.PENDING
      """)
  boolean hasPendingFor(@Param("projectId") long projectId, @Param("userId") long userId);

  List<TeamRequest> findAllByTargetIdOrRequesterId(Long targetId, Long requesterId);

  List<TeamRequest> findAllByProjectIdIn(Collection<Long> projectIds);
}
