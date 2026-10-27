"""
X-Request-ID correlation: the Spring API forwards the id of the browser request that caused a
call, so one id can be followed through all three services' logs.
"""
import contextvars
import logging
import re
import uuid

_request_id = contextvars.ContextVar("request_id", default="-")
_VALID = re.compile(r"^[A-Za-z0-9._-]{8,64}$")


class RequestIdMiddleware:
	def __init__(self, get_response):
		self.get_response = get_response

	def __call__(self, request):
		incoming = request.META.get("HTTP_X_REQUEST_ID", "")
		request_id = incoming if _VALID.match(incoming) else str(uuid.uuid4())
		token = _request_id.set(request_id)
		try:
			response = self.get_response(request)
		finally:
			_request_id.reset(token)
		response["X-Request-ID"] = request_id
		return response


class RequestIdLogFilter(logging.Filter):
	def filter(self, record):
		record.request_id = _request_id.get()
		return True
