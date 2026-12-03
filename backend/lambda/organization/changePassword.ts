import { requireRole } from '../auth'

/**
 * Change Organization password: checks the request before the password is changed.
 *
 * This Lambda is in the VPC, which cannot reach the Cognito API, so it only checks
 * that the caller is an Organization, that the retyped password matches, and that the
 * new password differs from the old one. The frontend then calls Cognito ChangePassword
 * itself (see frontend/src/app/organization/changePassword). Cognito checks that the
 * old password is correct and that the new password meets the pool's password policy.
 */

/**
 * Incoming JSON payload (sent with the ID token in the Authorization header):
 *
 {
   "oldPassword": "OldPassw0rd",
   "newPassword": "NewPassw0rd",
   "confirmPassword": "NewPassw0rd"
 }
 */
interface RequestPayload {
    oldPassword: string,
    newPassword: string,
    confirmPassword: string
}

interface ResponsePayload {
    statusCode: number,        // always exists
    message?: string,
    error?: string
}

export const handler = async (event: RequestPayload): Promise<ResponsePayload> => {
    // assume this will fail until proven that it will succeed.
    let response: ResponsePayload = { statusCode: 400 }

    try {
        requireRole(event, 'Organization')

        const { oldPassword, newPassword, confirmPassword } = event

        // make sure old, new, and confirmed password all exist and are strings
        if (typeof oldPassword !== 'string' || typeof newPassword !== 'string' || typeof confirmPassword !== 'string'
            || !oldPassword || !newPassword || !confirmPassword) {
            throw new Error("oldPassword, newPassword, and confirmPassword are required")
        }
        if (newPassword !== confirmPassword) {
            throw new Error("New passwords do not match")
        }
        if (newPassword === oldPassword) {
            throw new Error("New password must be different from the old password")
        }

        response.statusCode = 200
        response.message = "New password is valid"

    } catch (error) {
        response.error = error instanceof Error ? error.message : String(error)
    }

    return response
}
