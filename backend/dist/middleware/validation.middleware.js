"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.validate = validate;
exports.parseIdParam = parseIdParam;
const apiResponse_1 = require("../utils/apiResponse");
function validate(schemas) {
    return (req, _res, next) => {
        try {
            if (schemas.params) {
                req.params = schemas.params.parse(req.params);
            }
            if (schemas.query) {
                const parsed = schemas.query.parse(req.query);
                // Express 4 exposes req.query as a getter in some setups; assigning the
                // parsed object keeps coerced numbers/booleans available to controllers.
                Object.defineProperty(req, 'query', {
                    value: parsed,
                    writable: true,
                    enumerable: true,
                    configurable: true,
                });
            }
            if (schemas.body) {
                req.body = schemas.body.parse(req.body);
            }
            next();
        }
        catch (error) {
            next(error);
        }
    };
}
function parseIdParam(value, label = 'id') {
    const id = Number(value);
    if (!Number.isInteger(id) || id <= 0) {
        throw apiResponse_1.ApiError.badRequest(`Invalid ${label}.`, 'INVALID_ID');
    }
    return id;
}
//# sourceMappingURL=validation.middleware.js.map