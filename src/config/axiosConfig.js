import axios from 'axios';
import { API_CONFIG } from './api';
import { installRequestCoordinator } from '../services/requestCoordinator';
import { recordRequestMetric, getRequestMetrics, getRenderMetrics } from '../services/performanceMetrics';

const coordinator = installRequestCoordinator(axios, { apiBase:API_CONFIG.BASE_URL, onMetric:import.meta.env.DEV ? recordRequestMetric : undefined });
if (import.meta.env.DEV) {
    window.rolanRequestMetrics = getRequestMetrics;
    window.rolanRenderMetrics = getRenderMetrics;
}

const authorizationInterceptor = axios.interceptors.request.use(
    (config) => {
        const token = localStorage.getItem('token');
        if (token) {
            config.headers.Authorization = `Bearer ${token}`;
        }
        return config;
    },
    (error) => {
        return Promise.reject(error);
    }
);

const authenticationInterceptor = axios.interceptors.response.use(
    (response) => response,
    (error) => {
        if (error.response?.status === 401) {
            localStorage.removeItem('token');
            localStorage.removeItem('user');
            localStorage.removeItem('rol');
            localStorage.removeItem('permisos');
            coordinator.clear();
        }
        return Promise.reject(error);
    }
);

if (import.meta.hot) import.meta.hot.dispose(() => {
    coordinator.dispose();
    axios.interceptors.request.eject(authorizationInterceptor);
    axios.interceptors.response.eject(authenticationInterceptor);
    delete window.rolanRequestMetrics;
    delete window.rolanRenderMetrics;
});

export default axios;
