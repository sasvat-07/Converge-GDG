package dev.converge.api.profile;

import dev.converge.api.profile.ProfileDtos.MemberRef;
import java.util.Collection;
import java.util.HashMap;
import java.util.Map;
import org.springframework.stereotype.Component;

/** Batch lookup of display names for user ids (one query instead of one per row). */
@Component
public class MemberDirectory {

  private final ProfileRepository profiles;

  public MemberDirectory(ProfileRepository profiles) {
    this.profiles = profiles;
  }

  public Map<Long, MemberRef> refs(Collection<Long> userIds) {
    Map<Long, MemberRef> out = new HashMap<>();
    if (userIds.isEmpty()) return out;
    for (Profile p : profiles.findAllByUserIdIn(userIds)) {
      out.put(p.getUser().getId(), ref(p));
    }
    for (Long id : userIds) out.putIfAbsent(id, new MemberRef(id, null, null));
    return out;
  }

  public static MemberRef ref(Profile p) {
    return new MemberRef(p.getUser().getId(), displayName(p), p.getAvatarColor());
  }

  /** Name to show; falls back to the e-mail's local part so lists never show a blank. */
  public static String displayName(Profile p) {
    if (p.getName() != null && !p.getName().isBlank()) return p.getName();
    String email = p.getUser().getEmail();
    int at = email.indexOf('@');
    return at > 0 ? email.substring(0, at) : email;
  }
}
