import hmac

from django.conf import settings
from rest_framework.permissions import BasePermission

SERVICE_TOKEN_HEADER = "HTTP_X_SERVICE_TOKEN"


class HasServiceToken(BasePermission):
	"""
	Allows a request only when it carries the shared service token (X-Service-Token).

	Fails closed: with no token configured every request is refused, except in DEBUG where the
	check is skipped so local development works without extra setup.
	"""

	message = "A valid service token is required."

	def has_permission(self, request, view):
		expected = settings.SERVICE_TOKEN
		if not expected:
			return bool(settings.DEBUG)
		provided = request.META.get(SERVICE_TOKEN_HEADER, "")
		return hmac.compare_digest(provided.encode(), expected.encode())
