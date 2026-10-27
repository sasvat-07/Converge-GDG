package dev.converge.api.project;

/**
 * The single project-type taxonomy shared by the API, the web app (via {@code /api/meta/taxonomy})
 * and the ML service. {@link #mlCategory} is the engagement category the matching model is tuned
 * for (it keys the per-type alpha weight and preferred experience levels in the ML service).
 */
public enum ProjectType {
  SOFTWARE_DEVELOPMENT("Software Development", "hackathon"),
  WEB_APP("Web App", "hackathon"),
  MOBILE_APP("Mobile App", "hackathon"),
  DATA_SCIENCE("Data Science / ML", "research"),
  RESEARCH("Research", "research"),
  DESIGN("Design", "hackathon"),
  HACKATHON("Hackathon", "hackathon"),
  OPEN_SOURCE("Open Source", "open_source"),
  STARTUP("Startup", "startup"),
  OTHER("Other", "hackathon");

  private final String label;
  private final String mlCategory;

  ProjectType(String label, String mlCategory) {
    this.label = label;
    this.mlCategory = mlCategory;
  }

  public String label() {
    return label;
  }

  public String mlCategory() {
    return mlCategory;
  }
}
