#!/bin/sh
# The API and the ML service own separate databases on the same server.
set -eu
psql -v ON_ERROR_STOP=1 --username "$POSTGRES_USER" --dbname "$POSTGRES_DB" <<SQL
CREATE DATABASE converge_ml OWNER "$POSTGRES_USER";
SQL
