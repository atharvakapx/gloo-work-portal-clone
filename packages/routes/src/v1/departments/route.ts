import type {
    CreateDepartmentApiResponse,
    DeleteDepartmentApiResponse,
    GetAllDepartmentsApiResponse,
    GetDepartmentByIdApiResponse,
    GetDepartmentOptionsApiResponse,
    UpdateDepartmentApiResponse,
} from "@gloo-work-portal/api-types";
import { API_RESPONSE_STATUS_CODES } from "@gloo-work-portal/constants/api";
import { USER_TYPES } from "@gloo-work-portal/constants/db";
import {
    getErrorApiResponse,
    getRequestParams,
    getSuccessApiResponse,
    validateReqBody,
} from "@gloo-work-portal/utils/api";
import { getErrorMessage, tryCatch } from "@gloo-work-portal/utils/general";
import {
    createDepartmentSchema,
    updateDepartmentSchema,
} from "@gloo-work-portal/validators/department";
import { Hono } from "hono";
import {
    createDepartment,
    deleteDepartment,
    getAllDepartments,
    getDepartmentById,
    listDepartmentOptions,
    updateDepartment,
} from "../../functions/department";
import type { HonoVariables } from "../../types";
import { checkAuthOrRejectUnauthorized } from "../../utils/auth";

const departmentsRoutes = new Hono<{ Variables: HonoVariables }>().basePath(
    "/departments"
);

departmentsRoutes.post(
    "/",
    checkAuthOrRejectUnauthorized({ allowedRoles: [USER_TYPES.ADMIN] }),
    async (c) => {
        const user = c.get("user");

        const { data, error } = await validateReqBody(
            c.req,
            createDepartmentSchema
        );

        if (error) {
            return c.json(
                getErrorApiResponse(error),
                API_RESPONSE_STATUS_CODES.BAD_REQUEST
            );
        }

        const [department, createDepartmentError] = await tryCatch(
            createDepartment({ ...data, submittedBy: user.id })
        );

        if (createDepartmentError) {
            const errorMessage = getErrorMessage(createDepartmentError);

            return c.json(
                getErrorApiResponse(errorMessage),
                API_RESPONSE_STATUS_CODES.INTERNAL_SERVER_ERROR
            );
        }

        return c.json(
            getSuccessApiResponse(
                department,
                "Department created successfully!"
            ) satisfies CreateDepartmentApiResponse,
            API_RESPONSE_STATUS_CODES.CREATED
        );
    }
);

departmentsRoutes.get(
    "/",
    checkAuthOrRejectUnauthorized({ allowedRoles: [USER_TYPES.ADMIN] }),
    async (c) => {
        const params = getRequestParams(c.req);

        const departments = await getAllDepartments(params);

        return c.json(
            getSuccessApiResponse(
                departments,
                "All departments fetched successfully!"
            ) satisfies GetAllDepartmentsApiResponse
        );
    }
);

departmentsRoutes.get(
    "/options",
    checkAuthOrRejectUnauthorized(),
    async (c) => {
        const options = await listDepartmentOptions();

        return c.json(
            getSuccessApiResponse(
                options,
                "Department options fetched successfully!"
            ) satisfies GetDepartmentOptionsApiResponse
        );
    }
);

departmentsRoutes.get(
    "/:id",
    checkAuthOrRejectUnauthorized({ allowedRoles: [USER_TYPES.ADMIN] }),
    async (c) => {
        const { id } = c.req.param();

        const department = await getDepartmentById(id);

        if (!department) {
            return c.json(
                getErrorApiResponse("Department not found!"),
                API_RESPONSE_STATUS_CODES.NOT_FOUND
            );
        }

        return c.json(
            getSuccessApiResponse(
                department,
                "Department fetched successfully!"
            ) satisfies GetDepartmentByIdApiResponse
        );
    }
);

departmentsRoutes.patch(
    "/:id",
    checkAuthOrRejectUnauthorized({ allowedRoles: [USER_TYPES.ADMIN] }),

    async (c) => {
        const { id } = c.req.param();

        const { data, error } = await validateReqBody(
            c.req,
            updateDepartmentSchema
        );

        if (error) {
            return c.json(
                getErrorApiResponse(error),
                API_RESPONSE_STATUS_CODES.BAD_REQUEST
            );
        }

        const [, updateDepartmentError] = await tryCatch(
            updateDepartment({ ...data, id })
        );

        if (updateDepartmentError) {
            const errorMessage = getErrorMessage(updateDepartmentError);

            return c.json(
                getErrorApiResponse(errorMessage),
                API_RESPONSE_STATUS_CODES.INTERNAL_SERVER_ERROR
            );
        }

        return c.json(
            getSuccessApiResponse(
                { id },
                "Department updated successfully!"
            ) satisfies UpdateDepartmentApiResponse,
            API_RESPONSE_STATUS_CODES.SUCCESS
        );
    }
);

departmentsRoutes.delete(
    "/:id",
    checkAuthOrRejectUnauthorized({ allowedRoles: [USER_TYPES.ADMIN] }),
    async (c) => {
        const { id } = c.req.param();

        const [, deleteError] = await tryCatch(deleteDepartment(id));

        if (deleteError) {
            const errorMessage = getErrorMessage(deleteError);

            return c.json(
                getErrorApiResponse(errorMessage),
                API_RESPONSE_STATUS_CODES.INTERNAL_SERVER_ERROR
            );
        }

        return c.json(
            getSuccessApiResponse(
                { id },
                "Department deleted successfully!"
            ) satisfies DeleteDepartmentApiResponse,
            API_RESPONSE_STATUS_CODES.SUCCESS
        );
    }
);

export { departmentsRoutes };
