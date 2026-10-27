package dev.converge.api.common;

import java.util.ArrayList;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Locale;
import java.util.Set;

public final class Strings {

  private Strings() {}

  public static boolean isBlank(String s) {
    return s == null || s.isBlank();
  }

  public static String trimToNull(String s) {
    if (s == null) return null;
    String t = s.trim();
    return t.isEmpty() ? null : t;
  }

  public static String normalizeEmail(String email) {
    return email == null ? null : email.trim().toLowerCase(Locale.ROOT);
  }

  /**
   * Trims every tag, drops blanks, splits accidental comma-joined values ("AI, ML" → "AI", "ML")
   * and removes case-insensitive duplicates while preserving the first spelling and order.
   */
  public static List<String> cleanTags(List<String> raw, int maxItems, int maxLength) {
    if (raw == null) return List.of();
    Set<String> seen = new LinkedHashSet<>();
    List<String> out = new ArrayList<>();
    for (String value : raw) {
      if (value == null) continue;
      for (String part : value.split(",")) {
        String tag = part.trim();
        if (tag.isEmpty()) continue;
        if (tag.length() > maxLength) tag = tag.substring(0, maxLength).trim();
        if (seen.add(tag.toLowerCase(Locale.ROOT))) out.add(tag);
        if (out.size() >= maxItems) return out;
      }
    }
    return out;
  }
}
