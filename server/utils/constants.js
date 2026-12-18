const constants = {
    BAD_REQUEST: "Bad request",
    INVALID_CREDENTIALS: "Incorrect email or password",
    EMAIL_ALREADY_EXIST: "An account with this email already exists",

    REGISTRATION_FAILED: "Account could not be created, try again",
    REGISTRATION_SUCCESS: "Account created",

    LOGIN_SUCCESS: "Signed in",

    TOKEN_MISSING: "Sign in to continue",
    INVALID_TOKEN: "Your session has expired, sign in again",
    FORBIDDEN: "You do not have permission to perform this action",

    PRICE_LIST_FAILED: "No plans are available right now",
    PRICE_LIST_SUCCESS: "Plans listed",
    SUBSCRIPTION_FAILED: "Checkout could not be started",
    SUBSCRIPTION_SUCCESS: "Checkout started",
    PRICE_ID_REQUIRED: "Choose a plan before continuing",
    INVALID_PRICE: "The selected plan is not available",
    STRIPE_CUSTOMER_MISSING: "No billing profile found for this account",
    SUBSCRIPTION_ALREADY_ACTIVE: "This account already has a plan. Change it from your account page",
    SESSION_ID_REQUIRED: "Checkout session id is required",
    SUBSCRIPTION_SESSION_INVALID: "Checkout session could not be found",
    SUBSCRIPTION_SESSION_MISMATCH: "This checkout session belongs to another account",
    SUBSCRIPTION_NOT_COMPLETED: "Payment for this checkout is not complete",
    SUBSCRIPTION_CONFIRMED: "Membership started",
    SUBSCRIPTION_STATUS_SUCCESS: "Membership status fetched",
    SUBSCRIPTION_REQUIRED_CODE: "SUBSCRIPTION_REQUIRED",
    SUBSCRIPTION_REQUIRED: "Choose a plan to start watching",

    WEBHOOK_NOT_CONFIGURED: "STRIPE_WEBHOOK_SECRET is not configured",
    WEBHOOK_SIGNATURE_INVALID: "Webhook signature verification failed",

    MOVIE_LIST_FAILED: "The catalogue could not be loaded, try again",
    TITLE_NOT_FOUND: "This title is no longer available",
}

module.exports = constants
