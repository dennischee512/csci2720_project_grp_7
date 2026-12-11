const assert = require("node:assert/strict");
const test = require("node:test");

const {
    getPasswordValidationError,
    getUsernameValidationError,
    isDuplicateUsernameError
} = require("../src/routes/userValidation");

test("username validation matches account management requirements", () => {
    assert.equal(getUsernameValidationError("valid_user-1"), null);
    assert.equal(getUsernameValidationError("  valid.user  "), null);
    assert.match(
        getUsernameValidationError("ab"),
        /3-50 characters/
    );
    assert.match(
        getUsernameValidationError("invalid username"),
        /only letters, numbers/
    );
    assert.match(
        getUsernameValidationError("a".repeat(51)),
        /3-50 characters/
    );
});

test("password validation reuses the existing eight-character minimum", () => {
    assert.equal(getPasswordValidationError("12345678"), null);
    assert.match(
        getPasswordValidationError("1234567"),
        /at least 8 characters/
    );
    assert.match(
        getPasswordValidationError(undefined),
        /at least 8 characters/
    );
});

test("duplicate username detection recognizes unique-index collisions", () => {
    assert.ok(isDuplicateUsernameError({
        code: 11000,
        keyPattern: { username: 1 }
    }));
    assert.ok(isDuplicateUsernameError({
        code: 11000,
        keyValue: { username: "taken" }
    }));
    assert.equal(isDuplicateUsernameError({ code: 11000 }), false);
});
