#!/usr/bin/env bash
# Import all 12 EventSphere collections into local MongoDB database "eventsphere"
set -e
DB_NAME="${1:-eventsphere}"
URI="${MONGODB_URI:-mongodb://127.0.0.1:27017}"

mongoimport --uri="$URI" --db="$DB_NAME" --collection="users" --file="database/collections/users.json" --jsonArray --drop
mongoimport --uri="$URI" --db="$DB_NAME" --collection="expos" --file="database/collections/expos.json" --jsonArray --drop
mongoimport --uri="$URI" --db="$DB_NAME" --collection="exhibitors" --file="database/collections/exhibitors.json" --jsonArray --drop
mongoimport --uri="$URI" --db="$DB_NAME" --collection="attendees" --file="database/collections/attendees.json" --jsonArray --drop
mongoimport --uri="$URI" --db="$DB_NAME" --collection="booths" --file="database/collections/booths.json" --jsonArray --drop
mongoimport --uri="$URI" --db="$DB_NAME" --collection="applications" --file="database/collections/applications.json" --jsonArray --drop
mongoimport --uri="$URI" --db="$DB_NAME" --collection="registrations" --file="database/collections/registrations.json" --jsonArray --drop
mongoimport --uri="$URI" --db="$DB_NAME" --collection="sessions" --file="database/collections/sessions.json" --jsonArray --drop
mongoimport --uri="$URI" --db="$DB_NAME" --collection="messages" --file="database/collections/messages.json" --jsonArray --drop
mongoimport --uri="$URI" --db="$DB_NAME" --collection="notifications" --file="database/collections/notifications.json" --jsonArray --drop
mongoimport --uri="$URI" --db="$DB_NAME" --collection="feedback" --file="database/collections/feedback.json" --jsonArray --drop
mongoimport --uri="$URI" --db="$DB_NAME" --collection="bookmarks" --file="database/collections/bookmarks.json" --jsonArray --drop
echo "EventSphere MongoDB database imported into $DB_NAME successfully."
