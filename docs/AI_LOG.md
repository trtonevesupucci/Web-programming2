# AI Usage Log

## Milestone 3

### Tools

- Claude Code (Claude Opus) in the terminal.

### What it was used for

- Reviewing the backend against the Milestone 3 requirements.
- Fixing services that called methods which did not exist (`ReservationService`, `OrderItemService`) and the wrong column name `number_of_guests` instead of `guests`.
- Adding field whitelisting and validation to all services, with `HttpException` for correct status codes.
- Adding the missing `OrderItem` routes.
- Fixing the public route check in `index.php` (every route was treated as public because every path starts with `/`).
- Implementing `RecipeService` for TheMealDB with timeout, error handling and logging.
- Writing `openapi.yaml` for all endpoints and the Swagger UI page.
- Moving secrets out of git with `config.example.php` and `.gitignore`.

### Important prompts

- "Go through the project requirements document and check if everything for Milestone 3 is correct, fix it if not, do not leave comments anywhere."

### Cases where the AI was wrong

1. **Tests ran against the real database.** The AI chained the SQL import and the config change into one command. The import failed, so the config change never happened, and the following test requests ran against `restaurant_db` and created a test user there. It was noticed because the responses contained old data from `restaurant_db` instead of the fresh sample data. The test user was deleted and tests were repeated against a separate `restaurant_db_m3test` database.
2. **Wrong URL rewriting with the PHP built-in server.** The first version of the base path fix in `index.php` stripped `SCRIPT_NAME` from the URL without checking that it is a PHP file. With the built-in server `SCRIPT_NAME` can be the request path itself, so `GET /users/email/jane@example.com` returned the root endpoint. It was noticed in the endpoint tests and fixed by stripping only when `SCRIPT_NAME` ends with `.php`, then verified on Apache.

## Milestone 4

### Tools

- Claude Code (Claude Opus) in the terminal, with the Claude in Chrome extension for testing the frontend in the browser.

### What it was used for

- Comparing the project with the Milestone 4 requirements and listing what was missing.
- Moving the error handler from `index.php` into `ErrorMiddleware` and adding `RequestLogMiddleware` for request logging.
- Logging logins, registrations, failed logins and rejected 401/403 requests.
- Adding `AuthMiddleware::identify()` so public routes still log the user when a token is sent.
- Adding customer names and item counts to the admin lists of orders and reservations, and documenting them in OpenAPI.
- Finding that the old frontend could not run as an SPA: SPApp was started without `templateDir`, so it looked for views in `./tpl/`, and this SPApp version never hides inactive sections.
- Rewriting the frontend so every entity is managed through AJAX: SPApp views, role based navigation and route guard, one service per entity, cart and checkout, order details with order item editing, reservations, profile, admin dashboard and admin CRUD pages, and the TheMealDB recipe section.
- Testing every flow in the browser and with curl against the separate database `restaurant_db_m4test`.

### Important prompts

- "You have the project requirements, go ahead and do milestone 4 carefully."

### Cases where the AI was wrong

1. **Double initialisation of the first view.** The first version of `app.js` set `location.hash` itself before `app.run()`. This fires a `hashchange` event, so SPApp ran the first view's `onReady` twice, the second time possibly before the template was loaded. It was noticed while reading the SPApp source again and fixed by passing the role based start view as `defaultView` and letting SPApp set the hash.
2. **Crash after registration.** After a successful registration the code called `$("#login-form")[0].reset()`. When the user never opened the login view, that element does not exist and the call throws a `TypeError`, so the automatic login would stop. It was noticed while reviewing the code and fixed with `$("#login-form").trigger("reset")`, which does nothing when the form is missing.
3. **Edit button for past reservations.** The reservation list showed "Edit" for pending reservations in the past, but the backend rejects any date in the past, so the form could never be saved. It was noticed during the browser test with the sample data from 2025 and fixed by showing only "Cancel" for past reservations.
