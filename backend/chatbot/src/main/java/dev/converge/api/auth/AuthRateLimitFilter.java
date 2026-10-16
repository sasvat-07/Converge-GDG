package dev.converge.api.auth;

import dev.converge.api.common.GlobalExceptionHandler;
import dev.converge.api.config.ConvergeProperties;
import io.github.bucket4j.Bandwidth;
import io.github.bucket4j.Bucket;
import io.github.bucket4j.ConsumptionProbe;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.io.IOException;
import java.time.Duration;
import java.time.Instant;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.TimeUnit;
import org.springframework.core.Ordered;
import org.springframework.core.annotation.Order;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ProblemDetail;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;
import tools.jackson.databind.json.JsonMapper;

/**
 * Throttles credential endpoints per client IP to slow down password guessing and sign-up spam.
 * In-memory token buckets are enough for a single instance; a shared store (Redis) would be needed
 * when running several API replicas.
 */
@Component
@Order(Ordered.HIGHEST_PRECEDENCE + 10)
public class AuthRateLimitFilter extends OncePerRequestFilter {

  private final ConvergeProperties.RateLimit config;
  private final JsonMapper mapper;
  private final Map<String, Entry> buckets = new ConcurrentHashMap<>();

  private record Entry(Bucket bucket, Instant lastSeen) {}

  public AuthRateLimitFilter(ConvergeProperties properties, JsonMapper mapper) {
    this.config = properties.auth().rateLimit();
    this.mapper = mapper;
  }

  @Override
  protected boolean shouldNotFilter(HttpServletRequest request) {
    return !config.enabled()
        || !"POST".equalsIgnoreCase(request.getMethod())
        || !request.getRequestURI().startsWith("/auth/");
  }

  @Override
  protected void doFilterInternal(
      HttpServletRequest request, HttpServletResponse response, FilterChain chain)
      throws ServletException, IOException {
    String key = request.getRequestURI() + "|" + request.getRemoteAddr();
    Bucket bucket =
        buckets
            .compute(
                key,
                (k, existing) ->
                    new Entry(existing == null ? newBucket() : existing.bucket(), Instant.now()))
            .bucket();
    ConsumptionProbe probe = bucket.tryConsumeAndReturnRemaining(1);
    if (probe.isConsumed()) {
      chain.doFilter(request, response);
      return;
    }
    long retryAfter = Math.max(1, TimeUnit.NANOSECONDS.toSeconds(probe.getNanosToWaitForRefill()));
    ProblemDetail problem =
        GlobalExceptionHandler.problem(
            HttpStatus.TOO_MANY_REQUESTS,
            "rate_limited",
            "Too many attempts. Try again in " + retryAfter + " seconds.");
    response.setStatus(HttpStatus.TOO_MANY_REQUESTS.value());
    response.setHeader("Retry-After", String.valueOf(retryAfter));
    response.setContentType(MediaType.APPLICATION_PROBLEM_JSON_VALUE);
    response.getWriter().write(mapper.writeValueAsString(problem));
  }

  private Bucket newBucket() {
    int perMinute = config.authRequestsPerMinute();
    return Bucket.builder()
        .addLimit(Bandwidth.builder().capacity(perMinute).refillGreedy(perMinute, Duration.ofMinutes(1)).build())
        .build();
  }

  /** Drop buckets of clients that have been idle, so memory stays bounded. */
  @Scheduled(fixedDelay = 10, timeUnit = TimeUnit.MINUTES)
  void evictIdle() {
    Instant cutoff = Instant.now().minus(Duration.ofMinutes(10));
    buckets.entrySet().removeIf(e -> e.getValue().lastSeen().isBefore(cutoff));
  }
}
