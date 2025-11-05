import { Hono } from "hono";
import type { HonoVariables } from "../../types";

const servicesRoutes = new Hono<{ Variables: HonoVariables }>().basePath(
    "/services"
);

// servicesRoutes.post(
//     "/",
//     checkAuthOrRejectUnauthorized({
//         allowedRoles: [USER_TYPES.ADMIN],
//     }),
//     async (c) => {
//         const user = c.get("user");

//         const { data, error } = await validateReqBody(
//             c.req,
//             createQuotationSchema
//         );

//         if (error) {
//             return c.json(
//                 getErrorApiResponse(error),
//                 API_RESPONSE_STATUS_CODES.BAD_REQUEST
//             );
//         }

//         const [quotation, createQuotationError] = await tryCatch(
//             createQuotation({ ...data, submittedBy: user.id })
//         );

//         if (createQuotationError) {
//             const errorMessage = getErrorMessage(createQuotationError);

//             return c.json(
//                 getErrorApiResponse(errorMessage),
//                 API_RESPONSE_STATUS_CODES.INTERNAL_SERVER_ERROR
//             );
//         }

//         return c.json(
//             getSuccessApiResponse(
//                 quotation,
//                 "Quotation created successfully!"
//             ) satisfies CreateQuotationApiResponse,
//             API_RESPONSE_STATUS_CODES.CREATED
//         );
//     }
// );

// servicesRoutes.get(
//     "/",
//     checkAppAccessOrRejectUnauthorized({
//         appName: APPS.QUOTATION_GENERATOR,
//         allowedAccessTypes: [APP_ACCESS_TYPES.ADMIN],
//     }),
//     async (c) => {
//         const params = getRequestParams(c.req);

//         const quotations = await getAllQuotations(params);

//         return c.json(
//             getSuccessApiResponse(
//                 quotations,
//                 "All quotations fetched successfully!"
//             ) satisfies GetAllQuotationsApiResponse
//         );
//     }
// );

// servicesRoutes.get(
//     "/:id",
//     checkAuthOrRejectUnauthorized({ allowedRoles: [USER_TYPES.ADMIN] }),
//     checkAppAccessOrRejectUnauthorized({
//         appName: APPS.QUOTATION_GENERATOR,
//         allowedAccessTypes: [APP_ACCESS_TYPES.ADMIN],
//     }),
//     async (c) => {
//         const { id } = c.req.param();

//         const quotation = await getQuotationById(id);

//         if (!quotation) {
//             return c.json(
//                 getErrorApiResponse("Quotation not found!"),
//                 API_RESPONSE_STATUS_CODES.NOT_FOUND
//             );
//         }

//         return c.json(
//             getSuccessApiResponse(
//                 quotation,
//                 "Quotation fetched successfully!"
//             ) satisfies GetQuotationByIdApiResponse
//         );
//     }
// );

export { servicesRoutes };
