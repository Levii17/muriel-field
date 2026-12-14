# Muriel Field
#### Video Demo: [Watch the demo](https://www.youtube.com/watch?v=UODOOOpIjp4)
#### Description:

Muriel Field is a lightweight web application built with Flask, Jinja, SQLite, and vanilla JavaScript for electricians to keep job records in one place. Rather than juggling paper notes or spreadsheets, a user can manage clients, create jobs, log circuits, record electrical test readings, track defects, and generate a clean, printable inspection record. Importantly, Muriel Field records and flags information—it does not certify installations. all generated outputs are explicitly labelled as inspection records rather than certificates of compliance, and no regulatory limit values are hard-coded into the software. instead, electricians enter limit values directly from their applicable wiring standard along with the exact source reference.

to run the project locally, create and activate a virtual environment, install dependencies from `requirements.txt`, export a `SECRET_KEY`, initialize the database with `flask --app muriel init-db`, and start the development server with `flask --app muriel run --debug`. when serving over HTTPS, set `MURIEL_SECURE_COOKIES=1`. necause the app ships with no built-in limits, test readings recorded without a matching rule are saved as `unchecked`. users add limits one at a time via the CLI (`flask --app muriel add-limit`), specifying the test type, optional protection type and rating, threshold value, and standard source. new limits start as unverified and trigger a notice on reports until checked and created with `--verified`.

### Project Structure

the repository is organized into documentation, application modules, templates, static assets, and automated tests:

* **`muriel/__init__.py`**: contains the Flask application factory, configuration loading, custom HTTP error pages, and a local-time template filter.
* **`muriel/schema.sql`**: defines all SQLite tables, `CHECK` constraints, composite foreign keys, and database triggers, serving as the single source of truth for data integrity.
* **`muriel/db.py`**: manages per-request SQLite database connections and ensures foreign key enforcement is switched on for every connection.
* **`muriel/security.py`**: generates and validates CSRF tokens across all state-changing `POST` requests.
* **`muriel/auth.py`**: implements user registration (with password hashing via `werkzeug.security`), login with session reset, logout, and the `login_required` decorator.
* **`muriel/guards.py`**: provides user-scoped ownership lookups (`job_is_editable`, `refuse_if_locked`) so routes cannot read or mutate another user's records or modify finalized jobs.
* **`muriel/limits.py`**: handles limit-value matching and determines whether a test reading passes, flags, or remains unchecked.
* **`muriel/clients.py`, `jobs.py`, `circuits.py`, `defects.py`**: implement the web routes and JSON preview endpoint (`/api/jobs/<id>/circuits/<cid>/check`) for managing clients, job lifecycle stages, circuits, readings, defects, and printable inspection reports.
* **`muriel/cli.py`**: registers custom Flask CLI commands (`init-db`, `add-limit`, and `list-limits`).
* **`muriel/templates/` & `muriel/static/`**: contain the Jinja HTML templates, CSS styling, and minimal vanilla JavaScript used solely for live reading checks in the browser.
* **`tests/test_schema.py` & `tests/test_app.py`**: automated `pytest` suites testing SQLite triggers and constraints directly, alongside end-to-end route tests covering workflows, cross-user isolation, job locking, CSRF protection, and limit checks.
* **`docs/notes.md` & `docs/project-brief.md`**: document architectural decisions, reasoning, and the original project scope.

### Design Choices & Trade-offs

several deliberate architectural choices prioritize data integrity, auditability, and safety over convenience:

1. **Snapshot immutability over live references**: when a reading is recorded, the database stores a copy of the active limit value and comparison direction rather than relying solely on a live foreign key. similarly, when a job advances to `reported`, client and electrician details are copied onto the job record. editing a client or updating a limit later will never rewrite historical inspection reports.
2. **Database-enforced invariants**: every table is scoped to a user through `clients` and `jobs`, backed by composite foreign keys and SQLite triggers. even if an application route had a bug, the database refuses cross-user links, blocks backward status transitions, and prevents edits once a job is `reported`.
3. **Server-side evaluation and "flag" terminology**: while vanilla JavaScript previews reading results live as the electrician types, the server runs the authoritative Python calculation upon submission. results use `flag` instead of `fail` to reflect that the tool assists human judgment rather than issuing legal certifications.
4. **Intentional scope boundaries**: to keep the system reliable and focused, features like multi-company roles, offline sync, PDF generation, account deletion, password resets, and inline reading edits (readings are deleted and re-entered while active) were deliberately excluded.