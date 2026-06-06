import axios from 'axios'
import { getToken } from '../context/AuthContext'

const api = axios.create({
  baseURL: '/api',
  headers: { 'Content-Type': 'application/json' },
})

// Adjunta el JWT en cada request si existe
api.interceptors.request.use((config) => {
  const token = getToken()
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

// Si el servidor responde 401, limpiar sesión y redirigir a login
api.interceptors.response.use(
  (res) => res,
  (err) => {
    if (err.response?.status === 401) {
      localStorage.removeItem('tm_token')
      localStorage.removeItem('tm_user')
      window.location.href = '/login'
    }
    console.error('Error en API:', err.response?.data || err.message)
    return Promise.reject(err)
  }
)

// --- Auth ---
export const authAPI = {
  login: (email, password) => api.post('/auth/login', { email, password }),
  me: () => api.get('/auth/me'),
  changePassword: (passwordActual, passwordNuevo) =>
    api.put('/auth/password', { passwordActual, passwordNuevo }),
}

// --- Usuarios ---
export const usuariosAPI = {
  getAll: () => api.get('/usuarios'),
  create: (data) => api.post('/usuarios', data),
  updateRol: (id, rol) => api.patch(`/usuarios/${id}/rol`, { rol }),
  toggleActivo: (id) => api.patch(`/usuarios/${id}/toggle-activo`),
  resetPassword: (id, password) => api.put(`/usuarios/${id}/password`, { password }),
}

// --- Municipalidades ---
export const municipalidadesAPI = {
  getAll: () => api.get('/municipalidades'),
  create: (data) => api.post('/municipalidades', data),
}

// --- Líneas ---
export const lineasAPI = {
  getAll: () => api.get('/lineas'),
  getById: (id) => api.get(`/lineas/${id}`),
  getEstaciones: (id) => api.get(`/lineas/${id}/estaciones`),
  getBuses: (id) => api.get(`/lineas/${id}/buses`),
  getDistancia: (id) => api.get(`/lineas/${id}/distancia`),
  getHorarios: (id) => api.get(`/lineas/${id}/horarios`),
  create: (data) => api.post('/lineas', data),
  update: (id, data) => api.put(`/lineas/${id}`, data),
  remove: (id) => api.delete(`/lineas/${id}`),
  upsertHorarios: (id, horarios) => api.put(`/lineas/${id}/horarios`, { horarios }),
}

// --- Estaciones ---
export const estacionesAPI = {
  getAll: () => api.get('/estaciones'),
  getById: (id) => api.get(`/estaciones/${id}`),
  getAccesos: (id) => api.get(`/estaciones/${id}/accesos`),
  getBusesEnRuta: (id) => api.get(`/estaciones/${id}/buses-en-ruta`),
  create: (data) => api.post('/estaciones', data),
  update: (id, data) => api.put(`/estaciones/${id}`, data),
  remove: (id) => api.delete(`/estaciones/${id}`),
  updateCoords: (id, latitud, longitud) => api.patch(`/estaciones/${id}/coords`, { latitud, longitud }),
}

// --- Recorridos ---
export const recorridosAPI = {
  create:       (data)    => api.post('/recorridos', data),
  update:       (id, data)=> api.put(`/recorridos/${id}`, data),
  remove:       (id)      => api.delete(`/recorridos/${id}`),
  getByBus:     (id, fecha)=> api.get(`/recorridos/bus/${id}`, { params: fecha ? { fecha } : {} }),
  getByEstacion:(id)      => api.get(`/recorridos/estacion/${id}`),
  getRecientes: (limite)  => api.get('/recorridos/recientes', { params: limite ? { limite } : {} }),
}

// --- Buses ---
export const busesAPI = {
  getAll: () => api.get('/buses'),
  create: (data) => api.post('/buses', data),
  updateParqueo: (id, parqueoId) => api.put(`/buses/${id}/parqueo`, { parqueoId }),
  updatePasajeros: (id, pasajeros, estacionId) =>
    api.put(`/buses/${id}/pasajeros`, { pasajeros, estacionId }),
  updateEstado: (id, estado) => api.patch(`/buses/${id}/estado`, { estado }),
  updateLinea: (id, linea_id) => api.patch(`/buses/${id}/linea`, { linea_id }),
}

// --- Pilotos ---
export const pilotosAPI = {
  getAll: () => api.get('/pilotos'),
  create: (data) => api.post('/pilotos', data),
  assignBus: (id, bus_id) => api.patch(`/pilotos/${id}/bus`, { bus_id }),
  updateEstado: (id, estado) => api.patch(`/pilotos/${id}/estado`, { estado }),
}

// --- Alertas ---
export const alertasAPI = {
  getAll: () => api.get('/alertas'),
  resolver: (id) => api.post(`/alertas/resolver/${id}`),
}

// --- Reportes ---
export const reportesAPI = {
  estaciones: () => api.get('/reportes/estaciones'),
  lineas: () => api.get('/reportes/lineas'),
  busesPorLinea: (id) => api.get(`/reportes/buses-por-linea/${id}`),
  pilotos: () => api.get('/reportes/pilotos'),
  alertas: () => api.get('/reportes/alertas'),
}
