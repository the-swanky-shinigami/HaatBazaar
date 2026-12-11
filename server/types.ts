export type Bindings = {
  DB: D1Database;
  ADMIN_SECRET_KEY: string;
  JWT_SECRET: string;
  ADMIN_UPI_VPA: string;
};

export type SellerJwtPayload = {
  sub: string;
  phone: string;
  role: 'seller';
  iat: number;
  exp: number;
};

export type Variables = {
  seller: SellerJwtPayload;
};

export type AppEnv = {
  Bindings: Bindings;
  Variables: Variables;
};
