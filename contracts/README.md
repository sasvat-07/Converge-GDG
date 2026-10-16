# Service contracts

JSON Schemas for the HTTP payloads that cross service boundaries. They are the single definition
both sides test against, so the Spring API and the Django ML service cannot drift apart silently:

* The Spring API's tests validate the payloads it builds (`MlPayloadFactory`) against these schemas.
* The ML service's tests validate that its responses match these schemas and that it accepts
  example payloads.

| Schema | Direction | Endpoint |
|---|---|---|
| `ml/resume-upsert.request.schema.json` | API → ML | `POST /api/resume/json/` |
| `ml/project-embed.request.schema.json` | API → ML | `POST /api/project/embed/` |
| `ml/match.response.schema.json` | ML → API | `POST /api/project/match/{project_id}/?top=N` |

All ML endpoints except `/health` require the `X-Service-Token` header. `X-Request-ID` is
forwarded for log correlation.

When you change a payload, update the schema in the same pull request; CI runs both test suites.
