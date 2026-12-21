# Restaurant Web Application

A responsive single-page web application for a restaurant. Customers browse the menu, place orders and book tables. Administrators manage users, categories, menu items, orders and reservations.

## Technology Stack

- **Frontend:** HTML5, CSS3, JavaScript, jQuery, jQuery SPApp
- **Backend:** PHP 8, FlightPHP, PDO
- **Database:** MySQL / MariaDB
- **Authentication:** JWT (firebase/php-jwt)
- **API documentation:** OpenAPI 3 with Swagger UI
- **External API:** TheMealDB

## Entities and Relationships

| Entity | Table | Relationships |
|---|---|---|
| User | `users` | has many orders, has many reservations |
| Category | `categories` | has many menu items |
| Menu item | `menu_items` | belongs to a category, appears in many order items |
| Order | `orders` | belongs to a user, has many order items |
| Order item | `order_items` | belongs to an order and to a menu item |
| Reservation | `reservations` | belongs to a user |

## Roles and Test Accounts

| Role | Email | Password |
|---|---|---|
| admin | admin@restaurant.com | password123 |
| customer | john@example.com | password123 |
| customer | jane@example.com | password123 |

- **admin** manages all entities: users, categories, menu items, orders, order items and reservations. Admins can also place orders and reservations for a customer.
- **customer** browses the menu and categories, places orders, changes the items of own pending orders, cancels own pending orders, manages own reservations and own profile.
- **guest** (not logged in) sees the home page, the menu and the recipe inspiration, and can register or log in.

## Backend Architecture

```
backend/
├── logs/                 info.log and error.log (not committed)
├── public/v1/docs/       Swagger UI and openapi.yaml
└── rest/
    ├── config.php        local configuration (not committed)
    ├── config.example.php
    ├── index.php         bootstrap, error handler, authentication
    ├── dao/              data access with PDO prepared statements
    ├── data/             roles
    ├── middleware/       JWT authentication and role checks
    ├── routes/           FlightPHP routes
    ├── services/         business logic and validation
    └── utils/            logger and HTTP exceptions
```

Request flow: route → middleware → service → DAO → database. Services are the only layer that uses DAO classes.

All responses are JSON with status codes `200`, `201`, `400`, `401`, `403`, `404`, `500` and `503` for an unavailable external API.

## Business Rules

- Passwords are hashed with bcrypt and never returned by the API.
- Registration always creates a customer. Only an admin can assign roles.
- Category names are unique. A category that still has menu items cannot be deleted.
- Menu item prices must be positive and the category must exist.
- Order prices are taken from the menu, not from the client. The order total is recalculated whenever items change.
- Only available menu items can be ordered. Items can only be changed while the order is pending.
- Delivered and cancelled orders are final. Customers can cancel only pending orders.
- Reservations must be in the future, between 10:00 and 22:00, at most 6 months ahead, for 1 to 20 guests, with at most 5 reservations per time slot.

## External API

The backend integrates [TheMealDB](https://www.themealdb.com/api.php) to provide recipe inspiration. In the UI it is shown as the "Chef's inspiration" section on the home page: a random recipe with photo, ingredients, instructions and a YouTube link, a button for another idea and a recipe search. It is available to guests and logged in users.

| Endpoint | Description |
|---|---|
| `GET /external/recipes/random` | random recipe |
| `GET /external/recipes/search?name=pasta` | search recipes by name |
| `GET /external/recipes/{id}` | recipe details |

The API key, base URL and timeout are stored in `config.php`. Requests time out after 5 seconds. Failures are written to `backend/logs/error.log` and the endpoint returns `503` with a user friendly message while the rest of the application keeps working.

## Authentication, Middleware and Logging

- Users register and log in through `/auth/register` and `/auth/login`. Passwords are hashed with bcrypt. Login returns a JWT that is valid for 24 hours.
- The frontend stores the token in `localStorage` and sends it as `Authorization: Bearer <token>` with every request.
- Middleware in `backend/rest/middleware`, registered in FlightPHP in `index.php`:
  - `AuthMiddleware`: `authenticate()` verifies the JWT on every protected route and returns `401` if it is missing, invalid or expired. `authorizeRole()` and `authorizeOwnerOrAdmin()` are the reusable role checks that return `403`.
  - `RequestLogMiddleware`: writes every request to the info log when the response is finished.
  - `ErrorMiddleware`: catches all exceptions, writes unexpected ones to the error log and returns a JSON message without stack traces, SQL or file paths.
- Logs are written to `backend/logs` (not committed):
  - `info.log`: every request (time, method, route, status, user, role, duration), successful logins and registrations, external API calls.
  - `error.log`: unhandled exceptions and database errors, failed logins, rejected `401`/`403` requests, external API failures.

Example lines:

```
[2026-12-21 00:59:51] INFO POST /users 201 user=1 role=admin 69ms
[2026-12-21 00:57:43] INFO LOGIN user=2 email=john@example.com role=customer
[2026-12-21 00:58:21] ERROR GET /users 403 user=2 role=customer Access denied: insufficient privileges
[2026-12-21 00:49:28] ERROR GET /categories 500 user=guest role=guest PDOException: SQLSTATE[HY000] [1049] Unknown database 'no_such_db' (BaseDao.php:12)
```

## Frontend

The frontend is a single page application built with jQuery SPApp, Bootstrap 5, DataTables, jQuery Validation and Toastr. All data comes from the REST API through AJAX.

- `frontend/index.html` defines one section per view. `assets/js/app.js` registers the views, checks which role may open which view and builds the navigation for guests, customers and admins.
- `frontend/utils/rest-client.js` adds the token to every request. On `401` the session is cleared and the user is sent to the login page, on `403` a permission message is shown.
- `frontend/services` contains one service per entity. Only these files call the REST API.

| View | Who | What |
|---|---|---|
| Home | everyone | landing page or personal dashboard, popular dishes, recipe inspiration |
| Menu | everyone | menu with category filter and search, add to cart |
| Cart | logged in | checkout of the cart, admin chooses the customer |
| My orders | customer | own orders, details, change items of a pending order, cancel |
| Reservations | customer | book a table, edit and cancel own reservations |
| Profile | logged in | account data, statistics, edit profile and password |
| Admin dashboard | admin | statistics, latest orders, upcoming reservations, most ordered dishes |
| Users, Categories, Menu items, Orders, Reservations | admin | full CRUD for every entity, order items are managed in the order details |

## API Documentation

Swagger UI: http://localhost/RijadTrtic/Web-Programming/backend/public/v1/docs/

## Running Locally

1. Copy the project into `C:\xampp\htdocs\RijadTrtic\Web-Programming`.
2. Start Apache and MySQL in XAMPP.
3. Create a database named `restaurant_db` and import `restaurant_db.sql`.
4. Copy `backend/rest/config.example.php` to `backend/rest/config.php` and fill in the database credentials, a JWT secret and the TheMealDB API key (`1` is the public test key).
5. Install dependencies:
   ```
   cd backend/rest
   composer install
   ```
6. Open http://localhost/RijadTrtic/Web-Programming/frontend/

## Deployed Application

Will be added in Milestone 5.
