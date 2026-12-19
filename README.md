# ScoreUp

ScoreUp is an English-only competition management application for SuperUPSI Games. The Laravel application uses MySQL and includes staff accounts, editions, teams and logos, public announcements, competition setup, fixtures, brackets, results, standings, medals, technician assignments, and competition rules.

## Local development

1. Install PHP 8.3 or later, Composer 2, Node.js 22.18 or later, and MySQL. Enable PHP's PDO MySQL extension.
2. Copy `.env.example` to `.env` and configure `DB_HOST`, `DB_PORT`, `DB_DATABASE`, `DB_USERNAME`, and `DB_PASSWORD`. Create the application database first.
3. Run `composer install`, `php artisan key:generate`, `php artisan migrate`, and `php artisan storage:link`.
4. Run `npm ci`, then `composer run dev`. Open <http://localhost:8000>.
5. Provision the first administrator with `php artisan scoreup:staff admin@example.com --role=admin`. The command prompts for a name and password. Public registration is disabled.

Use a separate MySQL database for tests. Set `DB_CONNECTION=mysql` and `DB_DATABASE` to the test database in your test environment before running `php vendor/bin/pest`. The default PHPUnit environment can run on in-memory SQLite for quick local checks.

## Deployment and monitoring

Configure a PHP host to serve the `public` directory over HTTPS. Set production database and mail credentials in the deployment environment. Run `composer install --no-dev --optimize-autoloader`, `npm ci`, `npm run build`, `php artisan migrate --force`, and `php artisan storage:link`. Keep `storage/app/public` persistent across releases. Set up a supervised `php artisan queue:work` process, check `/up` from your uptime service, and back up MySQL and the public disk.

## Tournament workflows

1. Create an edition and teams, then add a sport, venue, and competition from the administration dashboard.
2. Register active teams from the same edition and give them consecutive seeds starting at 1. Generate the fixtures once all seeds are ready.
3. Set schedules in Malaysia time. The scheduler checks venue availability, overlaps, team conflicts, and the competition rest settings. Admins publish schedules. Public fixtures and results belong to the current public edition and require a published schedule.
4. Assign technician access by edition, sport, or competition. Technicians need both result-entry and submission permission to submit a score. Schedule permission permits changes to unpublished fixtures.
5. Review submissions as an admin. Only official results advance the bracket and count in standings. Corrections retain the previous result and require a reason. If a change would replace teams in a fixture with a submitted or official result, the correction is rolled back. If progression would create a scheduling conflict, reschedule the affected fixture and retry review.

## Rules reconstructed from the legacy application

- Single elimination accepts 2, 4, 8, 16, or 32 consecutively seeded teams, using a mirrored seeded draw. Group-to-knockout accepts exactly six teams, allocated by snake seeding (seeds 1, 4, 5 in Group A and 2, 3, 6 in Group B). Each group plays a single round robin. A1 meets B2 and B1 meets A2.
- The old UI exposed points, goal difference, goals scored, and an unresolved tie-break state. Where the database implementation was unavailable, the Laravel port uses 3 points for a win, 1 for a draw, and 0 for a loss. Teams are ranked by points, goal difference, then goals scored. Qualification waits for all group results and an admin decision wherever teams are still tied for a qualifying position.
- Knockout ties require the advancing team to be selected. A competition can include a third-place match when it has semifinals. The final determines gold and silver, and the third-place match determines bronze. The medal tally uses only completed medal events and ranks teams by gold, then silver, then bronze.
- The available legacy participant registration interface covered team entries. This port also supports team entries.

## Migration scope

The original implementation remains available in the main checkout. The tournament behavior above was rebuilt from the legacy application code and the checked-in medal view. Existing staff, competition records and logos have not been imported. The public portal, staff sign-in, and role-specific workspaces use the legacy ScoreUp design.
