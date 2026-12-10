/**
 * Mensajes y etiquetas centralizadas de la aplicación para estados vacíos,
 * errores y textos informativos modificables desde un único lugar.
 */
export const APP_MESSAGES = {
  common: {
    NO_INFO: 'Sin información',
    NOT_AVAILABLE: 'Sin información disponible',
    UNEXPECTED_ERROR: 'Ha ocurrido un error inesperado. Por favor intente nuevamente.',
  },
  menu: {
    EMPTY_SIDEBAR: 'Sin información de menú disponible.',
  },
  store: {
    NOT_CREATED: 'No se han creado tiendas.',
    NO_RESULTS: 'No se encontraron tiendas con ese criterio.',
    NO_SELECTION: 'Sin tienda seleccionada',
    NO_SELECTION_TITLE: 'Ninguna tienda seleccionada actualmente',
    NO_SELECTION_DESCRIPTION:
      'Por favor cree o elija la tienda sobre la que desea supervisar ventas, arqueos e inventario.',
    LOAD_ERROR: 'No fue posible consultar las tiendas del propietario.',
    LOADING_LIST: 'Cargando tiendas disponibles...',
    LOADING_BY_TAX: 'Consultando datos de la empresa...',
  },
  branch: {
    NOT_CREATED: 'No se han creado sucursales aún.',
    NO_METRICS: 'Sin información',
    NO_STATUS: 'Sin estado',
  },
  employeeWorkspace: {
    EMPTY_LIST: 'No se encontraron espacios de trabajo asignados.',
    NO_RECORDS: 'Sin información de espacios de trabajo.',
  },
  employeeShift: {
    NO_ACTIVE_SHIFT: 'Sin turno activo',
    NO_TRANSACTIONS: 'No hay transacciones registradas en el turno.',
    NO_CASH_INFO: 'Sin información de caja',
  },
  auth: {
    LOGIN_SUCCESS: 'Sesión iniciada correctamente.',
    LOGIN_ERROR: 'No fue posible iniciar sesión. Por favor verifique sus credenciales.',
    EMPLOYEE_LOGIN_ERROR:
      'No fue posible iniciar sesión. Verifique sus credenciales e intente nuevamente.',
    COMPANY_NOT_FOUND:
      'No se encontró la empresa registrada con el tipo y número de identificación suministrados.',
    REGISTER_LOADING: 'Registrando usuario...',
    REGISTER_SUCCESS: 'Usuario registrado exitosamente. Ahora puede iniciar sesión.',
    REGISTER_ERROR: 'No fue posible completar el registro. Verifique los datos ingresados.',
    LOGOUT_SUCCESS: 'Sesión cerrada correctamente.',
  },
} as const;
