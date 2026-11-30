import { getApiErrorMessage } from '../../../services/apiClient.js';

const ROLES = new Set(['ADMIN', 'ATTENDANCE', 'PARTNER', 'TESTER']);

export function createAuthSession(client, storage) {
    let state = { status: 'checking', profile: null, authorizationRole: null, error: '', sessionExpired: false };
    let revision = 0;
    let loginEventId = 0;
    let pending;
    let profilePending;
    let logoutRequest;
    const listeners = new Set();
    const publish = value => { state = value; listeners.forEach(listener => listener()); };
    const clear = () => ['accessToken', 'refreshToken', 'userProfile'].forEach(key => storage.removeItem(key));
    const expire = (sessionExpired = false) => {
        revision++;
        pending = undefined;
        profilePending = undefined;
        clear();
        publish({ status: 'guest', profile: null, authorizationRole: null, error: '', sessionExpired });
    };
    const verify = () => {
        if (pending) return pending;
        const token = storage.getItem('accessToken');
        if (!token || token === 'undefined' || token === 'null') {
            expire();
            return Promise.resolve(null);
        }
        const attempt = revision;
        const loginEvent = state.loginEvent;
        let authorizationRole = null;
        let permissionProfile = null;
        publish({ status: 'checking', profile: null, authorizationRole, error: '', sessionExpired: false, loginEvent });

        const loadFullProfile = () => {
            if (profilePending) return profilePending;
            const request = Promise.resolve().then(() => client.get('/auth/me')).then(response => {
                const additionalProfile = response.data?.result || response.data?.data || response.data;
                if (!additionalProfile || typeof additionalProfile !== 'object' || Array.isArray(additionalProfile)) {
                    throw new Error('Thông tin hồ sơ chưa hợp lệ. Vui lòng thử lại.');
                }
                const profile = { ...additionalProfile, ...permissionProfile };
                if (attempt !== revision) return null;
                storage.setItem('userProfile', JSON.stringify(profile));
                publish({ status: 'authenticated', profile, authorizationRole, error: '', sessionExpired: false, loginEvent });
                return profile;
            }).catch(error => {
                if (attempt !== revision) return null;
                if (error.sessionExpired) {
                    expire(true);
                    return null;
                }
                publish({
                    status: 'profile-error',
                    profile: permissionProfile,
                    authorizationRole,
                    error: error?.isAxiosError || error?.response || error?.request
                        ? getApiErrorMessage(error, 'Không tải được thông tin tài khoản. Vui lòng thử lại.')
                        : error?.message || 'Không tải được thông tin tài khoản. Vui lòng thử lại.',
                    sessionExpired: false,
                    loginEvent,
                });
                throw error;
            }).finally(() => {
                if (profilePending === request) profilePending = undefined;
            });
            profilePending = request;
            return request;
        };

        const request = Promise.resolve().then(async () => {
            try {
                const permissionResponse = await client.get('/auth/permissions');
                const permissionData = permissionResponse.data?.result || permissionResponse.data?.data || permissionResponse.data;
                authorizationRole = permissionData?.role;
                if (!ROLES.has(authorizationRole)
                    || !permissionData?.email
                    || typeof permissionData?.status !== 'string'
                    || typeof permissionData?.fullName !== 'string') {
                    throw new Error('Thông tin quyền và tài khoản chưa hợp lệ. Vui lòng thử lại.');
                }
                permissionProfile = {
                    role: authorizationRole,
                    email: permissionData.email,
                    status: permissionData.status,
                    fullName: permissionData.fullName,
                };
                if (attempt !== revision) return null;
                storage.setItem('userProfile', JSON.stringify(permissionProfile));
                publish({ status: 'profile-loading', profile: permissionProfile, authorizationRole, error: '', sessionExpired: false, loginEvent });
                loadFullProfile().catch(() => {});
                return permissionProfile;
            } catch (error) {
                if (attempt !== revision) return null;
                if (error.sessionExpired) {
                    expire(true);
                    return null;
                }
                publish({
                    status: 'error',
                    profile: permissionProfile,
                    authorizationRole,
                    error: error?.isAxiosError || error?.response || error?.request
                        ? getApiErrorMessage(error, 'Không tải được thông tin tài khoản. Vui lòng thử lại.')
                        : error?.message || 'Không tải được thông tin tài khoản. Vui lòng thử lại.',
                    sessionExpired: false,
                    loginEvent,
                });
                throw error;
            } finally {
                if (pending === request) pending = undefined;
            }
        });
        pending = request;
        return request;
    };
    return {
        subscribe(listener) { listeners.add(listener); return () => listeners.delete(listener); },
        getSnapshot: () => state,
        verify,
        expire,
        logout(onComplete = () => {}) {
            if (logoutRequest) return logoutRequest;
            const refreshToken = storage.getItem('refreshToken');
            revision++;
            pending = undefined;
            profilePending = undefined;
            const attempt = revision;
            clear();
            publish({ status: 'logging-out', profile: state.profile, authorizationRole: state.authorizationRole, error: '' });
            const revoke = refreshToken ? Promise.resolve().then(() => client.delete('/auth/tokens', {
                data: { refreshToken }, publicRequest: true, anonymousRequest: true, timeout: 5000
            })).catch(() => {}) : Promise.resolve();
            // Keep feedback visible even when revocation completes immediately.
            logoutRequest = Promise.all([revoke, new Promise(resolve => setTimeout(resolve, 2000))]).then(() => {
                if (revision === attempt) {
                    onComplete();
                    publish({ status: 'guest', profile: null, authorizationRole: null, error: '' });
                }
            }).finally(() => { logoutRequest = undefined; });
            return logoutRequest;
        },
        async login(tokens, method = 'email') {
            revision++;
            pending = undefined;
            profilePending = undefined;
            storage.removeItem('userProfile');
            storage.setItem('accessToken', tokens.accessToken);
            if (tokens.refreshToken) storage.setItem('refreshToken', tokens.refreshToken);
            else storage.removeItem('refreshToken');
            publish({
                status: 'profile-loading',
                profile: null,
                authorizationRole: null,
                error: '',
                sessionExpired: false,
                loginEvent: { id: ++loginEventId, method },
            });
            try {
                const permissionProfile = await verify();
                if (!permissionProfile) {
                    throw new Error('Không xác minh được quyền tài khoản. Vui lòng đăng nhập lại.');
                }
                return permissionProfile;
            } catch (error) {
                expire();
                throw error;
            }
        },
        updateProfile(update) {
            if (state.status !== 'authenticated') return;
            const profile = typeof update === 'function' ? update(state.profile) : update;
            storage.setItem('userProfile', JSON.stringify(profile));
            publish({ ...state, profile });
        },
    };
}
