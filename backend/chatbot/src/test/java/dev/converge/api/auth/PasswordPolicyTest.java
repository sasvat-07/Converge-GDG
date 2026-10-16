package dev.converge.api.auth;

import static org.assertj.core.api.Assertions.assertThatCode;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import org.junit.jupiter.api.Test;

class PasswordPolicyTest {

  @Test
  void acceptsReasonablePasswords() {
    assertThatCode(() -> PasswordPolicy.check("Corr3ct-Horse-Battery", "ada@campus.edu")).doesNotThrowAnyException();
  }

  @Test
  void rejectsShortCommonRepetitiveOrPersonalPasswords() {
    assertThatThrownBy(() -> PasswordPolicy.check("abc", "a@b.c")).hasMessageContaining("at least 8");
    assertThatThrownBy(() -> PasswordPolicy.check("Password123", "a@b.c")).hasMessageContaining("too common");
    assertThatThrownBy(() -> PasswordPolicy.check("aaaaaaaaaab", "a@b.c")).hasMessageContaining("repetitive");
    assertThatThrownBy(() -> PasswordPolicy.check("ada.lovelace-1815", "ada.lovelace@campus.edu"))
        .hasMessageContaining("e-mail name");
  }
}
