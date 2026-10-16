# Legacy CI

`Jenkinsfile` is the original Jenkins pipeline. It is no longer used: CI/CD runs on GitHub Actions
(`.github/workflows/`), which covers everything it attempted and more (tests with real databases,
dependency and secret scanning, Trivy image scans, image publishing).

It is kept for reference, for example if a course requires a Jenkins pipeline. It will not work
as-is: its test stage needs Docker for Testcontainers, the OWASP plugin is not configured in
`pom.xml`, and it targets the old artifact name.
