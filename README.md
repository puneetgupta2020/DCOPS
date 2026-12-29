# DCOPS

A data center operations application for tasks, devices, users, maintenance,
incidents, and operational reports. Data is stored locally in SQLite.

## Run

Install Node.js 22.13 or later. No packages need to be installed.

```sh
export DCOMS_ADMIN_PASSWORD='choose-a-unique-password-of-at-least-12-characters'
npm start
```

Open http://127.0.0.1:3000 and sign in as `admin`. The password is only used
to create the first administrator; changing the environment variable later
does not reset it. Optionally set `DCOMS_ADMIN_USER` before first startup,
`DCOMS_DB` to change the database path, and `HOST` or `PORT` to change the
listening address. Back up the SQLite database regularly.

The server binds to localhost by default. For remote access, place it behind
an HTTPS reverse proxy, restrict access to trusted users, and set
`DCOMS_SECURE_COOKIE=1`. Sessions are held in memory and expire after eight
hours or on restart. Administrators manage accounts and roles; operators can
modify operational records; viewers have read-only access. Administrators
can reset other users' passwords and disable accounts.

Devices, tasks, incidents, maintenance/upgrade plans, and monitoring
observations can be added and updated. Each record has a change history.
Incidents require a resolution before they can be resolved or closed.
The dashboard summarizes inventory, incidents, and the latest observations.
Observations are entered manually: DCOPS does not poll devices, servers,
or networks or generate alerts automatically. Date/time fields are recorded
as entered; agree on a timezone for the installation.

## Test

```sh
npm test
```
