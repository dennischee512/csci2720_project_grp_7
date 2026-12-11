const USERNAME_PATTERN = /^[a-zA-Z0-9._-]{3,50}$/;
const PASSWORD_MIN_LENGTH = 8;

function getUsernameValidationError(username) {
    if (
        typeof username !== "string" ||
        !USERNAME_PATTERN.test(username.trim())
    ) {
        return "Username must be 3-50 characters and contain only letters, numbers, dots, underscores, or hyphens.";
    }

    return null;
}

function getPasswordValidationError(password) {
    if (
        typeof password !== "string" ||
        password.length < PASSWORD_MIN_LENGTH
    ) {
        return `Password must be at least ${PASSWORD_MIN_LENGTH} characters long.`;
    }

    return null;
}

function isDuplicateUsernameError(error) {
    return Boolean(
        error?.code === 11000 &&
        (error.keyPattern?.username || error.keyValue?.username)
    );
}

module.exports = {
    getPasswordValidationError,
    getUsernameValidationError,
    isDuplicateUsernameError
};
