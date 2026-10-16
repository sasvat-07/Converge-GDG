from django.db import connection
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import AllowAny
from rest_framework.response import Response


@api_view(["GET"])
@permission_classes([AllowAny])
def health_check(request):
	"""Liveness/readiness for monitoring. Public, and reveals nothing beyond up/down."""
	try:
		connection.ensure_connection()
		healthy = True
	except Exception:
		healthy = False

	return Response(
		{
			"status": "healthy" if healthy else "unhealthy",
			"database": "connected" if healthy else "unavailable",
			"service": "Converge Embedding & Matching API",
		},
		status=200 if healthy else 503,
	)


@api_view(["GET"])
def api_info(request):
	"""Endpoint index."""
	return Response({
		"status": "ok",
		"service": "Converge Embedding & Matching Microservice",
		"description": "Generates embeddings and performs candidate matching",
		"endpoints": {
			"resume_upsert": "POST /api/resume/json/ - Store resume JSON and its embedding",
			"resume_delete": "DELETE /api/resume/{resume_id}/ - Forget a resume",
			"project_embed": "POST /api/project/embed/ - Store project JSON and its embedding",
			"project_delete": "DELETE /api/project/{project_id}/ - Forget a project",
			"project_match": "POST /api/project/match/{project_id}/?top=5 - Rank candidates",
			"rating_submit": "POST /api/ratings/submit/ - Record a peer rating",
			"rating_user": "GET /api/ratings/user/{ratee_id}/ - Smoothed rating for a user",
		},
		"storage": "Own PostgreSQL database; receives data from the Spring API only",
	})
