import pytest
from django.test import override_settings

from projects.models import ProjectEmbedding, ProjectJSON
from ratings.models import Rating
from resumes.models import ResumeEmbedding, ResumeJSON
from tests.conftest import project_payload, resume_payload

pytestmark = pytest.mark.django_db


def test_health_is_public(anonymous):
	response = anonymous.get("/health")
	assert response.status_code == 200
	assert response.json()["status"] == "healthy"


@pytest.mark.parametrize(
	"method, path",
	[
		("post", "/api/resume/json/"),
		("delete", "/api/resume/1/"),
		("post", "/api/project/embed/"),
		("post", "/api/project/match/1/"),
		("delete", "/api/project/1/"),
		("post", "/api/ratings/submit/"),
		("get", "/api/ratings/user/1/"),
		("get", "/api/"),
	],
)
def test_everything_else_needs_the_service_token(anonymous, method, path):
	assert getattr(anonymous, method)(path, {}, format="json").status_code == 403
	anonymous.credentials(HTTP_X_SERVICE_TOKEN="wrong")
	assert getattr(anonymous, method)(path, {}, format="json").status_code == 403


@override_settings(SERVICE_TOKEN="", DEBUG=False)
def test_fails_closed_without_a_configured_token(client):
	assert client.post("/api/resume/json/", resume_payload(1), format="json").status_code == 403


def test_admin_is_not_routed_by_default(anonymous):
	assert anonymous.get("/admin/").status_code == 404


def test_resume_upsert_stores_json_embedding_and_user_id(client):
	response = client.post("/api/resume/json/", resume_payload(7, user_id=70), format="json")
	assert response.status_code == 201
	assert ResumeJSON.objects.get(resume_id=7).user_id == 70
	embedding = ResumeEmbedding.objects.get(resume_id=7)
	assert len(embedding.embedding) == 768 and "Python" in embedding.semantic_text
	# Upserting again updates in place.
	assert client.post("/api/resume/json/", resume_payload(7, skills=("Go",)), format="json").status_code == 200
	assert "Go" in ResumeEmbedding.objects.get(resume_id=7).semantic_text


def test_resume_upsert_validates_input(client):
	assert client.post("/api/resume/json/", {"resume_id": "abc"}, format="json").status_code == 400
	assert client.post("/api/resume/json/", {"resume_id": 1}, format="json").status_code == 400


def test_match_ranks_relevant_candidates_first(client):
	client.post("/api/resume/json/", resume_payload(1, skills=("Python", "Django")), format="json")
	client.post("/api/resume/json/", resume_payload(2, skills=("Figma", "Illustrator")), format="json")
	client.post("/api/resume/json/", resume_payload(3, skills=("Python", "Django"), completed=6), format="json")
	assert client.post("/api/project/embed/", project_payload(10), format="json").status_code == 201

	response = client.post("/api/project/match/10/?top=5", {}, format="json")
	assert response.status_code == 200
	matches = response.json()["matches"]
	ranked = [m["resume_id"] for m in matches]
	assert ranked[0] == 3  # same skills plus a track record
	assert ranked.index(1) < (ranked.index(2) if 2 in ranked else len(ranked))
	assert all(0 <= m["final_score"] <= 1 for m in matches)


def test_unknown_project_type_falls_back_to_the_default(client, caplog):
	client.post("/api/resume/json/", resume_payload(1), format="json")
	client.post("/api/project/embed/", project_payload(11, project_type="Software Development"), format="json")
	response = client.post("/api/project/match/11/", {}, format="json")
	assert response.status_code == 200
	assert response.json()["project_type"] == "hackathon"
	assert "Unknown project_type" in caplog.text


def test_match_of_unknown_project_is_404(client):
	assert client.post("/api/project/match/999/", {}, format="json").status_code == 404


def test_deletes_forget_everything_and_are_idempotent(client):
	client.post("/api/resume/json/", resume_payload(5), format="json")
	Rating.objects.create(rater_id=5, ratee_id=6, project_id="1", category_scores={}, raw_rating=4, adjusted_rating=4)
	Rating.objects.create(rater_id=6, ratee_id=5, project_id="1", category_scores={}, raw_rating=4, adjusted_rating=4)
	assert client.delete("/api/resume/5/").status_code == 204
	assert not ResumeJSON.objects.filter(resume_id=5).exists()
	assert not ResumeEmbedding.objects.filter(resume_id=5).exists()
	assert not Rating.objects.exists()
	assert client.delete("/api/resume/5/").status_code == 404

	client.post("/api/project/embed/", project_payload(20), format="json")
	assert client.delete("/api/project/20/").status_code == 204
	assert not ProjectJSON.objects.filter(project_id=20).exists()
	assert not ProjectEmbedding.objects.filter(project_id=20).exists()


def test_ratings_are_bayesian_smoothed(client):
	assert client.get("/api/ratings/user/9/").json() == {"global_rating": 3.5, "ratings_count": 0}
	scores = {"technical": 5, "reliability": 5, "communication": 5, "initiative": 5, "overall": 5}
	response = client.post(
		"/api/ratings/submit/",
		{"rater_id": 1, "ratee_id": 9, "project_id": "p1", "category_scores": scores},
		format="json",
	)
	assert response.status_code == 201
	assert response.json()["raw_rating"] == 5.0
	smoothed = client.get("/api/ratings/user/9/").json()
	assert smoothed["ratings_count"] == 1
	assert 3.5 < smoothed["global_rating"] < 5.0


def test_request_ids_are_echoed(client):
	response = client.get("/health", HTTP_X_REQUEST_ID="abc12345-xyz")
	assert response["X-Request-ID"] == "abc12345-xyz"
