import logging

from django.db import transaction
from rest_framework import status
from rest_framework.decorators import api_view
from rest_framework.response import Response

from external.embed_resume import embed_semantic_text
from external.semantic import build_semantic_text
from ratings.models import Rating

from .models import ResumeEmbedding, ResumeJSON
from .serializers import (
	ResumeEmbeddingSerializer,
	ResumeJSONInputSerializer,
	ResumeJSONSerializer,
)

logger = logging.getLogger(__name__)


@api_view(['POST'])
def upsert_resume_json(request):
	"""
	Store/update canonical resume JSON and generate/update its embedding in one step.
	Accepts either `resume_json` or `parsed_json` for convenience.

	POST /api/resume/json/
	Body: {
		"resume_id": 123,          # profile id in the Spring API
		"user_id": 45,             # optional: account id in the Spring API
		"resume_json" | "parsed_json": { ... }
	}
	"""
	input_serializer = ResumeJSONInputSerializer(data=request.data)

	if not input_serializer.is_valid():
		return Response(input_serializer.errors, status=status.HTTP_400_BAD_REQUEST)

	resume_id = input_serializer.validated_data['resume_id']
	resume_json = input_serializer.validated_data['resume_json']
	user_id = input_serializer.validated_data.get('user_id')

	try:
		resume_record, created = ResumeJSON.objects.update_or_create(
			resume_id=resume_id,
			defaults={"resume_json": resume_json, "user_id": user_id}
		)

		# Generate semantic text and embedding immediately
		semantic_text = build_semantic_text(resume_json)
		embedding = embed_semantic_text(semantic_text)

		resume_embedding, emb_created = ResumeEmbedding.objects.update_or_create(
			resume_id=resume_id,
			defaults={
				"semantic_text": semantic_text,
				"embedding": embedding,
				"user_id": user_id,
			}
		)

		output_serializer = ResumeJSONSerializer(resume_record)
		embedding_serializer = ResumeEmbeddingSerializer(resume_embedding)
		return Response(
			{
				"message": "Resume JSON and embedding stored successfully",
				"json_record": output_serializer.data,
				"embedding_record": embedding_serializer.data
			},
			status=status.HTTP_201_CREATED if created or emb_created else status.HTTP_200_OK
		)
	except Exception:
		logger.exception("Resume upsert failed for resume_id=%s", resume_id)
		return Response(
			{"error": "Resume JSON storage failed"},
			status=status.HTTP_500_INTERNAL_SERVER_ERROR
		)


@api_view(['DELETE'])
def delete_resume(request, resume_id):
	"""
	Forget everything stored for a resume (account deletion): its JSON, its embedding and every
	peer rating it gave or received.

	DELETE /api/resume/{resume_id}/
	"""
	with transaction.atomic():
		deleted = ResumeJSON.objects.filter(resume_id=resume_id).delete()[0]
		deleted += ResumeEmbedding.objects.filter(resume_id=resume_id).delete()[0]
		Rating.objects.filter(ratee_id=resume_id).delete()
		Rating.objects.filter(rater_id=resume_id).delete()
	if not deleted:
		return Response(status=status.HTTP_404_NOT_FOUND)
	return Response(status=status.HTTP_204_NO_CONTENT)


