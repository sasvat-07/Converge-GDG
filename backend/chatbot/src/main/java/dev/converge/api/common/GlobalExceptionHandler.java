package dev.converge.api.common;

import java.net.URI;
import java.util.LinkedHashMap;

import java.util.Map;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.HttpStatusCode;
import org.springframework.http.ProblemDetail;
import org.springframework.http.ResponseEntity;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.context.request.WebRequest;
import org.springframework.web.method.annotation.HandlerMethodValidationException;
import org.springframework.web.multipart.MaxUploadSizeExceededException;
import org.springframework.web.servlet.mvc.method.annotation.ResponseEntityExceptionHandler;
import tools.jackson.databind.DatabindException;

/**
 * Renders every error as an RFC 9457 {@link ProblemDetail}. Each body carries {@code status},
 * {@code title}, {@code detail} (human readable) and a stable {@code code}; validation failures add
 * an {@code errors} map of field → message.
 */
@RestControllerAdvice
public class GlobalExceptionHandler extends ResponseEntityExceptionHandler {

  private static final Logger log = LoggerFactory.getLogger(GlobalExceptionHandler.class);

  public static ProblemDetail problem(HttpStatusCode status, String code, String detail) {
    ProblemDetail pd = ProblemDetail.forStatusAndDetail(status, detail);
    pd.setType(URI.create("about:blank"));
    pd.setProperty("code", code);
    return pd;
  }

  @ExceptionHandler(ApiException.class)
  public ResponseEntity<ProblemDetail> handleApi(ApiException ex) {
    if (ex.getStatus().is5xxServerError()) {
      log.warn("{}: {}", ex.getCode(), ex.getMessage());
    } else {
      log.debug("{} [{}]: {}", ex.getStatus(), ex.getCode(), ex.getMessage());
    }
    return ResponseEntity.status(ex.getStatus())
        .body(problem(ex.getStatus(), ex.getCode(), ex.getMessage()));
  }

  @ExceptionHandler(AccessDeniedException.class)
  public ResponseEntity<ProblemDetail> handleAccessDenied(AccessDeniedException ex) {
    return ResponseEntity.status(HttpStatus.FORBIDDEN)
        .body(problem(HttpStatus.FORBIDDEN, "forbidden", "Access denied"));
  }

  @ExceptionHandler(jakarta.validation.ConstraintViolationException.class)
  public ResponseEntity<ProblemDetail> handleConstraintViolation(jakarta.validation.ConstraintViolationException ex) {
    Map<String, String> errors = new LinkedHashMap<>();
    ex.getConstraintViolations()
        .forEach(v -> errors.putIfAbsent(lastNode(v.getPropertyPath().toString()), v.getMessage()));
    ProblemDetail pd = problem(HttpStatus.BAD_REQUEST, "validation_failed", "Some parameters are invalid");
    pd.setProperty("errors", errors);
    return ResponseEntity.badRequest().body(pd);
  }

  private static String lastNode(String path) {
    int dot = path.lastIndexOf('.');
    return dot >= 0 ? path.substring(dot + 1) : path;
  }

  @ExceptionHandler(Exception.class)
  public ResponseEntity<ProblemDetail> handleUnexpected(Exception ex) {
    log.error("Unhandled exception", ex);
    return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
        .body(problem(HttpStatus.INTERNAL_SERVER_ERROR, "internal_error", "An unexpected error occurred"));
  }

  @Override
  protected ResponseEntity<Object> handleMaxUploadSizeExceededException(
      MaxUploadSizeExceededException ex,
      HttpHeaders headers,
      HttpStatusCode status,
      WebRequest request) {
    return ResponseEntity.status(HttpStatus.CONTENT_TOO_LARGE)
        .body(problem(HttpStatus.CONTENT_TOO_LARGE, "file_too_large", "The uploaded file is too large"));
  }

  @Override
  protected ResponseEntity<Object> handleHttpMessageNotReadable(
      HttpMessageNotReadableException ex,
      HttpHeaders headers,
      HttpStatusCode status,
      WebRequest request) {
    Throwable cause = ex.getMostSpecificCause();
    if (cause instanceof DatabindException dbe && !dbe.getPath().isEmpty()) {
      String field =
          dbe.getPath().stream()
              .map(r -> r.getPropertyName() != null ? r.getPropertyName() : "[" + r.getIndex() + "]")
              .reduce((a, b) -> b.startsWith("[") ? a + b : a + "." + b)
              .orElse("body");
      ProblemDetail pd = problem(HttpStatus.BAD_REQUEST, "validation_failed", "Some fields are invalid");
      pd.setProperty("errors", Map.of(field, "has an invalid value"));
      return ResponseEntity.badRequest().body(pd);
    }
    return ResponseEntity.badRequest()
        .body(problem(HttpStatus.BAD_REQUEST, "malformed_body", "The request body is not valid JSON"));
  }

  @Override
  protected ResponseEntity<Object> handleMethodArgumentNotValid(
      MethodArgumentNotValidException ex,
      HttpHeaders headers,
      HttpStatusCode status,
      WebRequest request) {
    Map<String, String> errors = new LinkedHashMap<>();
    ex.getBindingResult()
        .getFieldErrors()
        .forEach(fe -> errors.putIfAbsent(fe.getField(), fe.getDefaultMessage()));
    ex.getBindingResult()
        .getGlobalErrors()
        .forEach(ge -> errors.putIfAbsent(ge.getObjectName(), ge.getDefaultMessage()));
    ProblemDetail pd = problem(HttpStatus.BAD_REQUEST, "validation_failed", "Some fields are invalid");
    pd.setProperty("errors", errors);
    return ResponseEntity.badRequest().body(pd);
  }

  @Override
  protected ResponseEntity<Object> handleHandlerMethodValidationException(
      HandlerMethodValidationException ex,
      HttpHeaders headers,
      HttpStatusCode status,
      WebRequest request) {
    Map<String, String> errors = new LinkedHashMap<>();
    ex.getParameterValidationResults()
        .forEach(
            r ->
                errors.put(
                    r.getMethodParameter().getParameterName(),
                    r.getResolvableErrors().stream()
                        .map(e -> e.getDefaultMessage())
                        .findFirst()
                        .orElse("invalid")));
    ProblemDetail pd = problem(HttpStatus.BAD_REQUEST, "validation_failed", "Some parameters are invalid");
    pd.setProperty("errors", errors);
    return ResponseEntity.badRequest().body(pd);
  }

  @Override
  protected ResponseEntity<Object> createResponseEntity(
      Object body, HttpHeaders headers, HttpStatusCode statusCode, WebRequest request) {
    // Built-in MVC errors (malformed JSON, wrong method, …) get a "code" too.
    if (body instanceof ProblemDetail pd
        && (pd.getProperties() == null || !pd.getProperties().containsKey("code"))) {
      pd.setProperty("code", codeFor(statusCode));
    }
    return super.createResponseEntity(body, headers, statusCode, request);
  }

  private static String codeFor(HttpStatusCode status) {
    return switch (status.value()) {
      case 400 -> "bad_request";
      case 404 -> "not_found";
      case 405 -> "method_not_allowed";
      case 415 -> "unsupported_media_type";
      default -> "error";
    };
  }

}
