# Administrator User Management API

All endpoints require an authenticated administrator session. Responses omit
password hashes. User IDs are MongoDB `_id` values.

## Public registration

`POST /api/auth/register`

```json
{
  "username": "student1",
  "password": "example-password"
}
```

Returns `201 Created` with the account's ID, username, and `user` role. Usernames
must be 3-50 letters, numbers, dots, underscores, or hyphens. Passwords must
contain at least 8 characters. Duplicate usernames return `409 Conflict`;
registration does not accept a role or return password hashes.

## List users

`GET /api/users`

```json
{
  "data": [
    {
      "_id": "64f000000000000000000001",
      "username": "student1",
      "role": "user"
    }
  ]
}
```

## Create a user

`POST /api/users`

```json
{
  "username": "student1",
  "password": "example-password",
  "role": "user"
}
```

Returns `201 Created` with `{ "data": { "_id", "username", "role" } }`.
Usernames must be 3-50 letters, numbers, dots, underscores, or hyphens.
Passwords must contain at least 8 characters. Roles are `user` or `admin`.

## Update a user

`PUT /api/users/:id`

Send one or more of `username`, `role`, and `password`. Password is optional;
omitting it leaves the existing password unchanged. Password updates run through
the User model's password virtual and hashing middleware.

Returns `200 OK` with `{ "data": { "_id", "username", "role" } }`.

## Delete a user

`DELETE /api/users/:id`

Returns `200 OK`:

```json
{
  "message": "User deleted successfully.",
  "data": {
    "_id": "64f000000000000000000001",
    "username": "student1",
    "role": "user"
  }
}
```

An administrator cannot delete the account associated with their current
session. Deleting a user invalidates their existing sessions on the next
authenticated request.

## Errors

- `400 Bad Request`: invalid ID, username, role, password, or request fields.
- `401 Unauthorized`: no valid login session.
- `403 Forbidden`: logged-in account is not an administrator, or the
  administrator attempted to delete their active account.
- `404 Not Found`: the requested user does not exist.
- `409 Conflict`: username is already in use.
