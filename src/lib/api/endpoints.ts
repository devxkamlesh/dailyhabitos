export const endpoints = {
  auth: {
    login: '/auth/login',
    logout: '/auth/logout',
    refresh: '/auth/refresh',
  },
  habits: {
    list: '/habits',
    create: '/habits',
    get: (id: string) => `/habits/${id}`,
    update: (id: string) => `/habits/${id}`,
    delete: (id: string) => `/habits/${id}`,
  },
  rewards: {
    get: '/rewards',
  },
  payments: {
    createOrder: '/payments/create-order',
    verify: '/payments/verify',
  },
  ads: {
    impression: '/ads/impression',
  },
} as const;
